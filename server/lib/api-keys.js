// The AI key pool. Put as many API keys as you like (see api-keys/README.md); the guide uses the first one until the provider says it is
// out of quota (HTTP 429), then moves to the next, and so on. A key that is out for now is used again when its wait is over.
// A key the provider rejects (401/403: wrong or revoked) is skipped until the file changes or the server restarts.
//
// Where keys are read from, in this order (duplicates are ignored):
//   1. AI_API_KEY          one key (the original setting)
//   2. AI_API_KEYS         many keys, separated by commas, spaces or new lines  <- use this one on Vercel / Render
//   3. api-keys/keys.txt   one key per line; blank lines and lines starting with # are ignored; "key  # note" is fine.
//                          Read again whenever the file changes, so adding a key needs no restart. Keep it OUT of GitHub (it is in .gitignore).
// Keys are never logged in full (only the last 4 characters) and never sent anywhere except to the AI provider.
const fs = require('fs');
const path = require('path');

const FILE = process.env.AI_KEYS_FILE || path.join(__dirname, '..', '..', 'api-keys', 'keys.txt');
const PLACEHOLDER = /^(your|paste|put|example|xxx|changeme|<)/i;
const mask = k => '…' + String(k).slice(-4);

// text of a keys file -> [key]
function parseKeys(text) {
    return String(text || '').split(/\r?\n/).map(l => l.replace(/\s+#.*$/, '').replace(/^#.*$/, '').trim()).filter(k => k && !/\s/.test(k) && !PLACEHOLDER.test(k));
}
const split = v => String(v || '').split(/[\s,;]+/).filter(k => k && !PLACEHOLDER.test(k));

// How long to wait before using a key again after a 429: the provider's retry-after, else its message ("try again in 7m12s"), else a guess.
function waitSeconds(headers, body) {
    const h = Number(headers && headers.get && headers.get('retry-after'));
    if (h > 0) {
        return Math.min(h, 86400);
    }
    const m = String(body || '').match(/try again in\s+(?:(\d+)h)?\s*(?:(\d+)m(?!s))?\s*(?:([\d.]+)s)?/i);
    if (m && (m[1] || m[2] || m[3])) {
        return Math.min((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + Math.ceil(+m[3] || 0), 86400);
    }
    return /per day|\bTPD\b|\bRPD\b|daily/i.test(String(body || '')) ? 3600 : 60;
}

function createPool({ env = process.env, file = FILE, now = Date.now, warn = (...a) => console.warn(...a) } = {}) {
    let fileKeys = [];
    let seen = -1; // mtime of the keys file when it was last read
    const state = new Map(); // key -> { until, dead, uses }
    const read = () => {
        let t = 0;
        try {
            t = fs.statSync(file).mtimeMs;
        } catch {
            t = 0;
        }
        if (t !== seen) {
            seen = t;
            try {
                fileKeys = t ? parseKeys(fs.readFileSync(file, 'utf8')) : [];
            } catch {
                fileKeys = [];
            }
            state.forEach(s => { s.dead = false; }); // a changed file is a fresh start for rejected keys
        }
    };
    const all = () => {
        read();
        return [...new Set([...split(env.AI_API_KEY), ...split(env.AI_API_KEYS), ...fileKeys])];
    };
    const st = k => state.get(k) || (state.set(k, { until: 0, dead: false, uses: 0 }), state.get(k));
    return {
        count: () => all().length,
        // the first key (in order) that is not waiting and not rejected, skipping the ones already tried for this request
        pick(tried = new Set()) {
            const t = now();
            return all().find(k => !tried.has(k) && !st(k).dead && st(k).until <= t) || null;
        },
        cool(k, seconds) {
            st(k).until = now() + seconds * 1000;
            warn('[ai-keys] key ' + mask(k) + ' is out of quota, waiting ' + Math.round(seconds / 60 * 10) / 10 + ' min; using the next key');
        },
        reject(k) {
            st(k).dead = true;
            warn('[ai-keys] key ' + mask(k) + ' was rejected by the provider (wrong or revoked); skipping it');
        },
        used(k) {
            st(k).uses++;
        },
        // masked, for logs and tests
        status() {
            const t = now();
            return all().map(k => ({ key: mask(k), state: st(k).dead ? 'rejected' : st(k).until > t ? 'waiting' : 'ready', uses: st(k).uses }));
        }
    };
}

// Runs call(key) (which must return a fetch Response) with the first usable key. 429 -> next key; 401/403 -> next key; anything else is returned as is.
// When every key is used up it throws an error with .busy = true (the guide then says "busy, try again in a little while").
async function withKeys(pool, call) {
    const tried = new Set();
    for (;;) {
        const k = pool.pick(tried);
        if (!k) {
            const e = new Error('every AI key is out of quota or rejected');
            e.busy = true;
            throw e;
        }
        tried.add(k);
        const r = await call(k);
        if (r.status === 429 || r.status === 402) {
            pool.cool(k, waitSeconds(r.headers, await r.text().catch(() => '')));
            continue;
        }
        if (r.status === 401 || r.status === 403) {
            pool.reject(k);
            continue;
        }
        pool.used(k);
        return r;
    }
}

const shared = createPool();
module.exports = { createPool, withKeys, parseKeys, waitSeconds, pool: shared, FILE };
