// Answer cache for the career guide AI. Similar questions get the same stored reply, so the AI (about 700 calls a day for the whole site) is called less.
// Used by server/lib/assistant.js (Node server) and api/assistant.js (Vercel). Kept in memory: it empties when the server restarts, which is fine.
//
// The key is a hash of: the question with filler words removed and the rest sorted (so "free python courses" and "Python courses, free?" match),
// the job role, the level, and the skills still missing for that job (a list of skill names, the same for many students).
// It never holds a name, email, phone number or profile: those are not sent to this module at all, and a question that contains an email or a long number is not cached.
//
// A reply is NOT cached (or served) when it depended on something that changes or on the person:
//   - live Fyndr listings matched the question (listings change, and the reply would name them)
//   - the question was written with no job plan but the person has skills in their profile (the reply would be about that person)
//   - the question looks like it holds contact details
const crypto = require('crypto');
const { pool } = require('./api-keys');

const OFF = process.env.ANSWER_CACHE === 'off';
const TTL_MIN = Number(process.env.ANSWER_CACHE_MINUTES) || 360; // how long a stored reply may be served (6 hours)
const MAX_ENTRIES = Number(process.env.ANSWER_CACHE_MAX) || 500; // how many replies are kept; the least recently used go first

// Filler only. Words that change the meaning (free, paid, not, best, job, course, internship, why ...) stay in the key.
const FILLER = new Set('a an and are am as at be been but by can could do does did for from get got had has have how i if in is it its me my of on or our so than that the their then there these this those to us was we were what when where which who whom will with would you your please pls hi hello hey also just really very much many any some tell give show want need like know let should shall might may about'.split(' '));

const oneLine = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const sha = s => crypto.createHash('sha1').update(String(s)).digest('hex');

// "Free Python courses?" -> ['course', 'free', 'python']
function normalise(question) {
    const out = new Set();
    for (let w of String(question || '').toLowerCase().split(/[^a-z0-9+#.]+/)) {
        w = w.replace(/\.+$/, ''); // "sql." -> "sql" (".net" keeps its leading dot, "c++" and "c#" stay whole)
        if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) {
            w = w.slice(0, -1); // courses -> course
        }
        if (w && !FILLER.has(w)) {
            out.add(w);
        }
    }
    return [...out].sort();
}
// Identifies the same question across students (no role, no person). Feedback uses it to group votes.
const questionKey = q => {
    const w = normalise(q);
    return w.length ? sha(w.join(' ')).slice(0, 12) : '';
};
const hasContact = q => /@|\d{6,}/.test(String(q || '').replace(/[\s-]/g, ''));

function createCache({ ttlMs = TTL_MIN * 60e3, max = MAX_ENTRIES, now = Date.now, disabled = OFF } = {}) {
    const map = new Map(); // key -> { reply, exp }
    const s = { hits: 0, misses: 0, stored: 0, skipped: 0 };
    // -> a key, or '' when this question must not be cached
    function keyFor({ question, history = [], guide = null, me = null, lang = '' }) {
        const w = normalise(question);
        if (/[\u0900-\u0DFF]/.test(question) || disabled || !w.length || w.length > 40 || hasContact(question)) {
            return '';
        }
        if (!guide && me && Array.isArray(me.skills) && me.skills.length) {
            return ''; // the answer would be about this person's own skills
        }
        // a follow-up ("why?") only means something after the reply it follows, so that reply is part of the key (as a hash: never stored)
        const before = history.length ? sha(history.slice(-2).map(m => m.role + ':' + m.content).join('\n')) : '';
        const gaps = guide ? [...guide.missing].map(x => x.toLowerCase()).sort().join(',') : '';
        return sha([w.join(' '), guide ? guide.role.toLowerCase() : '', guide ? guide.level.toLowerCase() : '', gaps, before, guide ? (guide.done || []).join(',') + '>' + (guide.next || '') : '', lang === 'hi' || lang === 'kn' ? lang : ''].join('|'));
    }
    function get(key) {
        if (!key) {
            return null;
        }
        const e = map.get(key);
        if (!e || e.exp <= now()) {
            e && map.delete(key);
            s.misses++;
            return null;
        }
        map.delete(key); // move to the end: most recently used
        map.set(key, e);
        s.hits++;
        return e.reply;
    }
    function set(key, reply) {
        const text = String(reply || '').trim();
        if (!key || !text) {
            s.skipped++;
            return;
        }
        const t = now();
        if (map.size >= max) {
            for (const [k, e] of map) { // first drop what has expired ...
                if (e.exp <= t) {
                    map.delete(k);
                }
            }
            while (map.size >= max) { // ... then the least recently used
                map.delete(map.keys().next().value);
            }
        }
        map.delete(key);
        map.set(key, { reply: text.slice(0, 1500), exp: t + ttlMs });
        s.stored++;
    }
    return { keyFor, get, set, clear: () => map.clear(), stats: () => ({ ...s, size: map.size, max, ttlMinutes: Math.round(ttlMs / 60e3), disabled }) };
}

// The daily allowance for the whole site (ASSISTANT_DAILY, default 700). Free AI plans cap requests per day: stop politely before the provider does.
// Only real calls to the AI spend it: a refused question or a cached reply does not.
// With several keys (api-keys/keys.txt) the allowance grows with them: 700 per key, unless ASSISTANT_DAILY is set (then that number is used).
const defaultLimit = () => Number(process.env.ASSISTANT_DAILY) || 700 * Math.max(1, pool.count());
function createBudget(limit = defaultLimit, today = () => new Date().toISOString().slice(0, 10)) {
    let day = { d: '', n: 0 };
    return {
        spend() {
            const d = today();
            day = day.d === d ? day : { d, n: 0 };
            return ++day.n <= (typeof limit === 'function' ? limit() : limit);
        },
        used: () => day.n
    };
}

const shared = createCache();
const budget = createBudget();
module.exports = { normalise, questionKey, createCache, createBudget, cache: shared, budget, oneLine };
