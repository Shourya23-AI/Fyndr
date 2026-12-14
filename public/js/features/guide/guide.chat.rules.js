// Pure rules for the guide's saved chats and answer feedback (no Firebase here, so they can be tested on their own).
//   users/{uid}/chats/{chatId}     one saved "Ask the guide" conversation. Only that student can read it (firestore.rules).
//   aiFeedback/{uid}_{qk}          one thumbs rating, or one refused question, per student per question. Staff read it; it holds no name or email.
const oneLine = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const list = (a, n) => (Array.isArray(a) ? a : []).slice(0, 15).map(x => oneLine(x, n)).filter(Boolean);

export const MAX_CHATS = 30; // chats kept per student (the oldest are deleted)
export const MAX_MESSAGES = 40; // messages kept per chat (20 questions)

// Contact details a student may type into a question are removed before anything is logged for staff.
export const redact = s => oneLine(s, 400).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]').replace(/\+?\d[\d\s-]{5,}\d/g, '[number]');

// A short id for "the same question" when the server did not send one (it normally does: server/lib/answer-cache.js questionKey).
export function localKey(q) {
    const w = [...new Set(String(q || '').toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean))].sort().join(' ');
    let h = 5381;
    for (let i = 0; i < w.length; i++) {
        h = ((h << 5) + h + w.charCodeAt(i)) >>> 0;
    }
    return 'l' + h.toString(36).padStart(8, '0');
}

const guideOf = g => (g && typeof g === 'object' && oneLine(g.role, 80) ? {
    role: oneLine(g.role, 80), level: oneLine(g.level, 30), qualification: oneLine(g.qualification, 60), experience: oneLine(g.experience, 40),
    have: list(g.have, 40), missing: list(g.missing, 40)
} : {});

// A chat as it is stored. Throws when there is nothing to save.
export function cleanChat(c, now = Date.now()) {
    const messages = (Array.isArray(c && c.messages) ? c.messages : [])
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-MAX_MESSAGES)
        .map(m => ({
            role: m.role, content: m.content.trim().slice(0, m.role === 'user' ? 600 : 2500),
            ...(m.rate === 1 || m.rate === -1 ? { rate: m.rate } : {}), ...(typeof m.qk === 'string' && /^[a-z0-9]{6,16}$/.test(m.qk) ? { qk: m.qk } : {})
        }));
    if (!messages.length) {
        throw new Error('Nothing to save yet.');
    }
    const guide = guideOf(c.guide);
    return {
        title: oneLine((messages.find(m => m.role === 'user') || messages[0]).content, 60) || 'Chat',
        role: guide.role || '', guide, messages,
        created: Number.isFinite(c.created) ? c.created : now, updated: now
    };
}

// One feedback record: a thumbs rating (1 or -1) for an answer, or a refused question (rating 0, refused true).
export function cleanFeedback(f, now = new Date()) {
    const q = redact(f && f.q).slice(0, 200);
    if (q.length < 2) {
        throw new Error('No question to rate.');
    }
    const refused = !!(f && f.refused);
    const rating = refused ? 0 : f.rating === 1 ? 1 : f.rating === -1 ? -1 : 0;
    if (!refused && !rating) {
        throw new Error('Pick thumbs up or down.');
    }
    const qk = /^[a-z0-9]{6,16}$/.test(String(f.qk || '')) ? f.qk : localKey(q);
    return {
        q, qk, rating, refused, why: refused && ['off', 'blocked'].includes(f.why) ? f.why : '',
        role: oneLine(f.role, 80), ...(!refused && f.a ? { a: redact(f.a).slice(0, 300) } : {}),
        day: now.toISOString().slice(0, 10), at: now.getTime()
    };
}

// What staff see: the questions the gate refused most, and the answers rated down most. Each record is one student, so counts are students.
export function aggregateFeedback(rowsIn, top = 10) {
    const by = new Map();
    const t = { up: 0, down: 0, refused: 0 };
    for (const r of Array.isArray(rowsIn) ? rowsIn : []) {
        if (!r || !r.qk) {
            continue;
        }
        const e = by.get(r.qk) || { qk: r.qk, q: '', up: 0, down: 0, refused: 0, why: '', a: '', role: '', last: 0 };
        r.refused ? (e.refused++, t.refused++, e.why = r.why || e.why) : r.rating === 1 ? (e.up++, t.up++) : r.rating === -1 ? (e.down++, t.down++) : 0;
        if ((r.at || 0) >= e.last) {
            e.last = r.at || 0;
            e.q = r.q || e.q;
            e.role = r.role || e.role;
            e.a = r.rating === -1 && r.a ? r.a : e.a;
        }
        by.set(r.qk, e);
    }
    const all = [...by.values()];
    const rank = (k) => all.filter(e => e[k] > 0).sort((a, b) => b[k] - a[k] || b.last - a.last).slice(0, top);
    return { totals: { ...t, questions: all.length }, refused: rank('refused'), down: rank('down') };
}
