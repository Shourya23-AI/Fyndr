// Fyndr assistant brain: finds the listings, course topics and job roles that match a question (retrieval),
// then asks your own Llama (served by Ollama) to answer using ONLY that information.
// Nothing leaves your machine: the model runs where Ollama runs.
const fs = require('fs');
const path = require('path');
const { db } = require('../db/store');
const expiryRule = require('./expiry');
const { post, extras, provider } = require('./reply-extras');
const { gate, intent, BLOCKED } = require('./scope');
const { RULES } = require('./rules');
const { ground } = require('./ground');
const { cache, budget, questionKey } = require('./answer-cache');

// Free route: set AI_API_KEY (a Groq key works) and the server talks to that OpenAI-compatible API. Without a key it uses Ollama (your own Llama).
const { pool, withKeys } = require('./api-keys'); // one or many keys (api-keys/keys.txt, AI_API_KEYS, AI_API_KEY): the next one is used when a key runs out
const AI_BASE = (process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
const AI_MODEL = process.env.AI_MODEL || 'openai/gpt-oss-120b';
const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'fyndr'; // the model made from ai/Modelfile (ollama create fyndr -f ai/Modelfile)
// The daily allowance (ASSISTANT_DAILY, default 700 for the whole site) lives in answer-cache.js: only real AI calls spend it, never refusals or cached replies.
const TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS) || 60000;
const CATALOG = path.join(__dirname, '..', '..', 'public', 'catalog');

const { words, oneLine, top, searchWords, pickLive, counts } = require('./match'); // shared with the Vercel function

// The built-in catalog is a list of compact rows. For the assistant only the distinct topics and roles matter.
let topics = null;
function loadTopics() {
    if (topics) {
        return topics;
    }
    topics = { courses: [], jobs: [] };
    const read = f => {
        try {
            return JSON.parse(fs.readFileSync(path.join(CATALOG, f), 'utf8')).rows || [];
        } catch {
            return [];
        }
    };
    const seenC = new Map();
    for (const [title, , cat, , skills] of read('catalog-courses.json')) {
        if (!seenC.has(title)) {
            seenC.set(title, { title, cat, skills: String(skills || '') });
        }
    }
    topics.courses = [...seenC.values()];
    const seenJ = new Map();
    for (const [title, kind, , city, cat, skills] of read('catalog-jobs.json')) {
        const j = seenJ.get(title) || { title, kind, cat, skills: String(skills || ''), cities: new Set() };
        if (city) {
            j.cities.add(city);
        }
        seenJ.set(title, j);
    }
    topics.jobs = [...seenJ.values()].map(j => ({ ...j, cities: [...j.cities].slice(0, 8) }));
    // every whole word that appears in a role or course title (used to recognise career topics the gate's word list does not know)
    topics.titleWords = new Set([...topics.jobs, ...topics.courses].flatMap(x => words(x.title)));
    return topics;
}

// Everything the model may use for one question.
async function retrieve(question, history, me, guide) {
    const ws = searchWords(question, history, guide?.role, me?.skills);
    const t = loadTopics();
    const isExpired = await expiryRule();
    const want = intent([question, ...(history || []).filter(m => m.role === 'user').slice(-1).map(m => m.content)].join(' '));
    const live = pickLive(db.listings, isExpired, ws, 6, want);
    const totals = counts(db.listings, isExpired); // the same approved, not-expired listings that GET /api/listings serves
    // Role entries are skill information only (not openings, not on Fyndr as listings): the model is told so, and they carry no cities or links.
    const roles = want.open && !ws.length ? [] : top(t.jobs, x => (x.title + ' ' + x.skills + ' ' + x.cat).toLowerCase(), ws, 4)
        .map(x => ({ role: x.title, skills: x.skills }));
    const courses = top(t.courses, x => (x.title + ' ' + x.skills + ' ' + x.cat).toLowerCase(), ws, 5).map(x => ({ topic: x.title, skills: x.skills }));
    return { live, totals, roles, courses, want, search: ws.slice(0, 4).join(' ') };
}


const progressLine = g => (g.done && g.done.length ? ` They finished these roadmap steps: ${g.done.join(', ')}.${g.next ? ' Their next step is ' + g.next + '.' : ''} Mention this when it helps.` : '');
function buildMessages(question, history, ctx, me, guide) {
    // Privacy: the name, email, phone and profile place never go to the AI provider. Skills go only when there is no job plan (the plan already lists them).
    const who = !guide && me && me.skills?.length ? `Person's skills: ${me.skills.slice(0, 10).map(x => oneLine(x, 40)).join(', ')}` : '';
    const plan = guide ? `\nThe person is working toward: ${guide.role}${guide.level ? ' (current level: ' + guide.level + ')' : ''}.${guide.have.length ? ' Skills they already have: ' + guide.have.join(', ') + '.' : ''}${guide.missing.length ? ' Skills still missing: ' + guide.missing.join(', ') + '.' : ''}${guide.qualification ? ' Qualification: ' + guide.qualification + '.' : ''}${guide.experience ? ' Experience: ' + guide.experience + '.' : ''} Tailor the answer to this.${progressLine(guide)}` : '';
    const asked = ctx.want && ctx.want.open ? `The person is asking for openings or courses. ${ctx.live.length ? 'Fyndr has ' + ctx.live.length + ' matching listing(s) below.' : 'Fyndr has NO matching listing right now.'}` : 'The person did not ask for openings.';
    const data = `Fyndr listings (approved, on Fyndr now; the ONLY openings you may mention): ${JSON.stringify(ctx.live.map(({ id, ...x }) => x))}\nOpen on Fyndr right now (all listings, by type): ${JSON.stringify(ctx.totals || {})}\n${asked}\nBackground only, NOT openings (skills for roles and course topics): ${JSON.stringify({ roleSkills: ctx.roles, courseTopics: ctx.courses })}\n${who}${plan}`;
    return [{ role: 'system', content: RULES + '\n\n' + data }, ...history, { role: 'user', content: question }];
}

const cleanGuide = g => g && typeof g === 'object' && oneLine(g.role, 80) ? {
    role: oneLine(g.role, 80), level: oneLine(g.level, 30), qualification: oneLine(g.qualification, 60), experience: oneLine(g.experience, 40),
    have: (Array.isArray(g.have) ? g.have : []).slice(0, 15).map(x => oneLine(x, 40)).filter(Boolean),
    missing: (Array.isArray(g.missing) ? g.missing : []).slice(0, 15).map(x => oneLine(x, 40)).filter(Boolean),
    done: (Array.isArray(g.done) ? g.done : []).slice(0, 15).map(x => oneLine(x, 40)).filter(Boolean), next: oneLine(g.next, 40)
} : null;
async function ask(question, history, me, guideIn, lang) {
    const guide = cleanGuide(guideIn);
    // Off-topic or rule-breaking questions are answered here for free: the AI is not called and the daily allowance is not spent.
    const refusal = gate(question);
    if (refusal) {
        return { reply: refusal, live: [], search: '', blocked: true, why: refusal === BLOCKED ? 'blocked' : 'off', qk: questionKey(question) };
    }
    const ctx = await retrieve(question, history, me, guide);
    // A similar question already answered: serve the stored reply. No AI call, and the daily allowance is not spent.
    // Not used when live listings matched or the person asked for openings (the reply would name them or say there are none, and listings change).
    const ck = ctx.live.length || ctx.want.open ? '' : cache.keyFor({ question, history, guide, me, lang });
    const hit = cache.get(ck);
    if (hit) {
        return { reply: hit, live: [], search: ctx.search, qk: questionKey(question) };
    }
    if (!budget.spend()) {
        const e = new Error('daily limit');
        e.busy = true;
        throw e;
    }
    const messages = buildMessages(question, history, ctx, me, guide);
    messages[0].content += extras(guide, lang);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
        const hosted = pool.count() > 0;
        const r = hosted
            ? await withKeys(pool, key => { const p = provider(key, AI_BASE, AI_MODEL); return post(p.url, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, signal: ctl.signal,
                body: JSON.stringify({ ...p.extra, messages, temperature: 0.3, max_tokens: 1500 })
            }); })
            : await fetch(OLLAMA_URL + '/api/chat', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
                body: JSON.stringify({ model: OLLAMA_MODEL, stream: false, messages, options: { temperature: 0.3, num_predict: 700, num_ctx: 4096 } })
            });
        if (r.status === 429) {
            const e = new Error('provider rate limit');
            e.busy = true;
            throw e;
        }
        if (!r.ok) {
            throw new Error('AI provider answered ' + r.status);
        }
        const d = await r.json();
        const text = String(hosted ? d?.choices?.[0]?.message?.content : d?.message?.content || '').trim().slice(0, 2500);
        if (!text) {
            throw new Error('Empty answer');
        }
        const g2 = ground(text, { live: ctx.live, open: ctx.want.open }).reply;
        cache.set(ck, g2);
        return { reply: g2, live: ctx.live, search: ctx.search, qk: questionKey(question) };
    } finally {
        clearTimeout(timer);
    }
}
module.exports = { RULES, progressLine, ask, retrieve, buildMessages, cleanGuide };
