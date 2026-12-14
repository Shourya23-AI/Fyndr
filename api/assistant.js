// Vercel serverless version of POST /api/assistant (the "Ask the guide a question" AI).
// Needs ONE environment variable in Vercel: AI_API_KEY (your Groq key). Optional: AI_MODEL, AI_BASE_URL.
// The key is read only here, on the server. It never goes in the browser or in GitHub.
// The listings the AI may name are read from Firestore (server/lib/live-listings.js); nothing to set up for that.
const crypto = require('crypto');
const { gate, intent, BLOCKED } = require('../server/lib/scope');
const { RULES } = require('../server/lib/rules');
const { ground } = require('../server/lib/ground');
const { cache, budget, questionKey } = require('../server/lib/answer-cache');

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'fyndr-aiml4';
const { post, extras, deltas, provider } = require('../server/lib/reply-extras');
const { searchWords, pickLive, counts } = require('../server/lib/match');
const { source, isExpired } = require('../server/lib/live-listings'); // the site's approved listings, read from Firestore
const { pool, withKeys } = require('../server/lib/api-keys'); // on Vercel set AI_API_KEYS (many keys) or AI_API_KEY (one)
const AI_BASE = (process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
const AI_MODEL = process.env.AI_MODEL || 'openai/gpt-oss-120b';
const LIMIT = Number(process.env.ASSISTANT_LIMIT) || 10; // messages per person ...
const WINDOW = 10 * 60e3; // ... per 10 minutes (best effort: each server instance counts on its own)
const hits = new Map();

let certs = {}, certsExp = 0;
async function getCerts() {
    if (Date.now() < certsExp) return certs;
    try {
        const r = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com', { signal: AbortSignal.timeout(8000) });
        if (r.ok) {
            const m = (r.headers.get('cache-control') || '').match(/max-age=(\d+)/);
            certs = await r.json();
            certsExp = Date.now() + (m ? m[1] * 1000 : 36e5);
        }
    } catch { certsExp = Date.now() + 30e3; }
    return certs;
}
async function verifyFb(tok) {
    try {
        const [h, p, s] = String(tok).split('.');
        if (!s) return null;
        const head = JSON.parse(Buffer.from(h, 'base64url'));
        const pay = JSON.parse(Buffer.from(p, 'base64url'));
        const now = Date.now() / 1000;
        if (head.alg !== 'RS256' || pay.aud !== PROJECT_ID || pay.iss !== 'https://securetoken.google.com/' + PROJECT_ID || !pay.sub || pay.exp < now || pay.iat > now + 300) return null;
        const cert = (await getCerts())[head.kid];
        if (!cert) return null;
        return crypto.createVerify('RSA-SHA256').update(h + '.' + p).verify(cert, Buffer.from(s, 'base64url')) ? pay : null;
    } catch { return null; }
}

const oneLine = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const list = (a, n) => (Array.isArray(a) ? a : []).slice(0, 15).map(x => oneLine(x, 40)).filter(Boolean);


const send = (res, code, obj) => res.status(code).setHeader('Cache-Control', 'no-store').json(obj);

module.exports = async (req, res) => {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
    if (process.env.ASSISTANT === 'off') return send(res, 503, { error: 'The assistant is turned off.' });
    const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const fb = await verifyFb(tok);
    if (!fb) return send(res, 401, { error: 'Please sign in to ask the guide.' });
    if (!pool.count()) return send(res, 503, { error: 'The guide is offline right now. Please try again later.' });

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    const message = oneLine(body.message, 600);
    if (!message) return send(res, 400, { error: 'Type a question first.' });

    const now = Date.now();
    const mine = (hits.get(fb.sub) || []).filter(t => now - t < WINDOW);
    if (mine.length >= LIMIT) return send(res, 429, { error: 'You are asking very fast. Please wait a few minutes.' });
    hits.set(fb.sub, [...mine, now]);

    const history = (Array.isArray(body.history) ? body.history : []).slice(-6)
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
    const g = body.guide && typeof body.guide === 'object' && oneLine(body.guide.role, 80) ? {
        role: oneLine(body.guide.role, 80), level: oneLine(body.guide.level, 30), qualification: oneLine(body.guide.qualification, 60),
        experience: oneLine(body.guide.experience, 40), have: list(body.guide.have), missing: list(body.guide.missing), done: list(body.guide.done), next: oneLine(body.guide.next, 40)
    } : null;

    // off-topic and rule-breaking questions are answered here for free; the AI is not called
    const refusal = gate(message);
    if (refusal) return send(res, 200, { reply: refusal, live: [], search: '', blocked: true, why: refusal === BLOCKED ? 'blocked' : 'off', qk: questionKey(message) });

    // a similar question already answered: no AI call and the daily allowance is not spent (best effort: each server instance has its own cache and count)
    // The listings that match this question (read from Firestore, kept in memory). If Firestore cannot be reached there are none and the AI still answers.
    // A reply that depended on listings is never cached or served from the cache: listings change.
    const want = intent([message, ...history.filter(m => m.role === 'user').slice(-1).map(m => m.content)].join(' '));
    const all = await source.get().catch(() => []); // the site's approved listings (the same ones the Jobs page shows), read from Firestore
    const live = pickLive(all, isExpired, searchWords(message, history, g && g.role, null), 6, want);
    const totals = counts(all, isExpired);
    const ck = live.length || want.open ? '' : cache.keyFor({ question: message, history, guide: g, lang: body.lang });
    const hit = cache.get(ck);
    if (hit) return send(res, 200, { reply: hit, live: [], search: '', qk: questionKey(message) });
    if (!budget.spend()) return send(res, 503, { error: 'The guide is busy right now. Please try again in a little while.' });

    const plan = g ? `\nThe person is working toward: ${g.role}${g.level ? ' (current level: ' + g.level + ')' : ''}.${g.have.length ? ' Skills they have: ' + g.have.join(', ') + '.' : ''}${g.missing.length ? ' Skills still missing: ' + g.missing.join(', ') + '.' : ''}${g.qualification ? ' Qualification: ' + g.qualification + '.' : ''}${g.experience ? ' Experience: ' + g.experience + '.' : ''}${g.done.length ? ' Roadmap steps they finished: ' + g.done.join(', ') + '.' + (g.next ? ' Next step: ' + g.next + '.' : '') + ' Mention this when it helps.' : ''}` : '';
    const asked = want.open ? `The person is asking for openings or courses. ${live.length ? 'Fyndr has ' + live.length + ' matching listing(s) below.' : 'Fyndr has NO matching listing right now.'}` : 'The person did not ask for openings.';
    const data = `\n\nFyndr listings (approved, on Fyndr now; the ONLY openings you may mention): ${JSON.stringify(live.map(({ id, ...x }) => x))}\nOpen on Fyndr right now (all listings, by type): ${JSON.stringify(totals)}\n${asked}`;
    try {
        const r = await withKeys(pool, key => { const p = provider(key, AI_BASE, AI_MODEL); return post(p.url, {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(p.timeout),
            body: JSON.stringify({ ...p.extra, temperature: 0.3, max_tokens: 1500, stream: !!body.stream, messages: [{ role: 'system', content: RULES + data + plan + extras(g, body.lang) }, ...history, { role: 'user', content: message }] })
        }); });
        if (r.status === 429) return send(res, 503, { error: 'The guide is busy right now. Please try again in a little while.' });
        if (!r.ok) console.warn('AI provider answered', r.status);
        if (!r.ok) return send(res, 503, { error: 'The guide is offline right now. Please try again later.' });
        if (body.stream) {
            res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' });
            let all = '';
            for await (const t of deltas(r.body)) {
                all += t;
                res.write(JSON.stringify({ t }) + '\n');
            }
            all = all.trim().slice(0, 2500);
            all = ground(all, { live, open: want.open }).reply; // the finished reply may carry one soft note; the browser replaces the streamed text with it
            all && cache.set(ck, all);
            return res.end(all ? JSON.stringify({ done: true, reply: all, live, search: '', qk: questionKey(message) }) + '\n' : '');
        }
        const d = await r.json();
        const text = ground(String(d?.choices?.[0]?.message?.content || '').trim().slice(0, 2500), { live, open: want.open }).reply;
        if (!text) return send(res, 503, { error: 'The guide is offline right now. Please try again later.' });
        cache.set(ck, text);
        return send(res, 200, { reply: text, live, search: '', qk: questionKey(message) });
    } catch (e) {
        if (res.headersSent) return res.end(); // cut off mid-answer: the browser asks again without streaming
        if (e && e.busy) return send(res, 503, { error: 'The guide is busy right now. Please try again in a little while.' }); // every key is used up for now
        return send(res, 503, { error: 'The guide is offline right now. Please try again later.' });
    }
};
