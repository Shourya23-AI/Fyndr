// "Ask the guide": sends one typed question, plus the job being checked and the skill gaps, to the Fyndr server, which asks the AI.
// No name, email or contact details are sent.
// Each conversation is also saved to the student's own account (guide.chats.js) so a refresh keeps it, and every answer can be rated (guide.feedback.js).
import { fb } from '../../services/firebase/firebase-init.js';
import { API_BASE } from '../../core/api-base.js';

const labels = (g, have) => ((g.a && g.a.items) || []).filter(i => (i.status === 'have') === have).map(i => i.label).slice(0, 15);
const history = [];
let chat = null; // the conversation being saved: { id, created, guide, messages: [{ role, content, rate?, qk? }] }
let saving = Promise.resolve();

const guideOf = g => (g.role ? {
    role: g.role.title, level: g.a && g.a.level, qualification: g.p && g.p.qualification, experience: g.p && g.p.experience,
    have: labels(g, true), missing: labels(g, false)
} : g.savedGuide || undefined); // a reopened chat has no live check: it uses the job and gaps it was saved with

const persist = () => {
    const c = chat;
    saving = c ? import('./guide.chats.js').then(m => m.saveChat(c.id, c)).catch(() => { }) : Promise.resolve(); // saving is a convenience: a failure never blocks the answer
    return saving;
};
export const whenSaved = () => saving;

// -> { reply, blocked, why, qk, index } (index = where the answer sits in the saved chat, used by the thumbs)
export async function askGuideFull(question, g, onText) {
    let guide = guideOf(g);
    if (guide) { // add what the student has ticked off on the roadmap
        try {
            const m = await import('./guide.progress.js');
            const p = m.forAI(await m.loadProgress(guide.role));
            if (p) {
                const done = p.done.map(x => x.toLowerCase());
                guide = { ...guide, ...p, missing: (guide.missing || []).filter(x => !done.includes(x.toLowerCase())) };
            }
        } catch { } // progress is a bonus: never block the question
    }
    const { getLang } = await import('./guide.i18n.js');
    const token = await fb.token();
    const call = stream => fetch(API_BASE + '/api/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ message: question, history: history.slice(-6), guide, lang: getLang(), stream })
    });
    let r = await call(!!onText);
    let d;
    if (r.ok && r.headers && /ndjson/.test(r.headers.get('content-type') || '')) {
        try {
            d = await (await import('./guide.stream.js')).readStream(r.body, onText);
        } catch {
            r = await call(false); // streaming failed: ask for the whole answer
        }
    }
    d = d || await r.json().catch(() => ({}));
    if (!r.ok) {
        throw new Error(d.error || 'The guide could not answer right now.');
    }
    if (d.blocked) { // a refused question is not part of the conversation and is not saved
        return { reply: d.reply, blocked: true, why: d.why, qk: d.qk, role: guide && guide.role };
    }
    history.push({ role: 'user', content: question }, { role: 'assistant', content: d.reply });
    chat = chat || { id: null, created: Date.now(), guide, messages: [] };
    if (!chat.id) {
        chat.id = (await import('./guide.chats.js')).newChatId();
    }
    chat.messages.push({ role: 'user', content: question }, { role: 'assistant', content: d.reply, ...(d.qk ? { qk: d.qk } : {}) });
    persist();
    return { reply: d.reply, live: d.live, qk: d.qk, index: chat.messages.length - 1, role: guide && guide.role };
}
export const askGuide = async (question, g) => (await askGuideFull(question, g)).reply;

// Thumbs on the answer at `index` of the open chat (1 = helpful, -1 = not helpful).
export async function rateAnswer(index, rating) {
    const m = chat && chat.messages[index];
    if (!m || m.role !== 'assistant') {
        throw new Error('That answer is not part of the open chat.');
    }
    const q = (chat.messages[index - 1] || {}).content || '';
    await (await import('./guide.feedback.js')).sendFeedback({ q, qk: m.qk, rating, role: chat.guide && chat.guide.role, a: m.content });
    m.rate = rating;
    persist();
}
// A question the free gate refused: counted for staff so they can see what people ask that the guide cannot help with.
export const logRefused = (q, r) => import('./guide.feedback.js').then(m => m.sendFeedback({ q, qk: r.qk, refused: true, why: r.why, role: r.role })).catch(() => { });

// Reopen a saved chat: its messages become the conversation again, so follow-up questions work.
export function openChat(c) {
    history.length = 0;
    history.push(...c.messages.map(m => ({ role: m.role, content: m.content })));
    chat = { id: c.id, created: c.created, guide: c.guide, messages: c.messages.map(m => ({ ...m })) };
}
export const openChatId = () => (chat && chat.id) || null;
export const forgetChat = id => {
    if (chat && chat.id === id) {
        resetAsk();
    }
};
export const resetAsk = () => {
    history.length = 0;
    chat = null;
};
