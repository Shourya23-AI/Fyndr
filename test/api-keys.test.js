// The AI key pool: many keys, the next one is used when a key runs out. No internet needed.  Run:  node test/api-keys.test.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fyndr-keys-'));
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('  FAIL', n)); };

(async () => {
    const { createPool, withKeys, parseKeys, waitSeconds } = require('../server/lib/api-keys');

    // ---------- reading keys ----------
    const text = '# my keys\n\ngsk_one   # first account\n  gsk_two  \nYOUR_KEY_HERE\npaste-your-key\ntwo words here\ngsk_one\n#gsk_commented\n';
    ok(parseKeys(text).join() === 'gsk_one,gsk_two,gsk_one', 'file: comments, blanks, notes and placeholders are ignored (' + parseKeys(text).join() + ')');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-'));
    const file = path.join(dir, 'keys.txt');
    fs.writeFileSync(file, 'file_a\nfile_b\n');
    const warns = [];
    let t = 1e6;
    const pool = createPool({ env: { AI_API_KEY: 'env_single', AI_API_KEYS: 'env_a, env_b\nfile_a' }, file, now: () => t, warn: m => warns.push(m) });
    ok(pool.count() === 5, 'keys come from AI_API_KEY, AI_API_KEYS and the file, without duplicates (' + pool.count() + ')');
    ok(pool.pick() === 'env_single', 'AI_API_KEY is used first');
    const none = createPool({ env: {}, file: path.join(dir, 'missing.txt') });
    ok(none.count() === 0 && none.pick() === null, 'no keys at all: count is 0 (the server falls back to Ollama)');
    fs.writeFileSync(file, 'file_a\nfile_b\nfile_c\n');
    fs.utimesSync(file, new Date(), new Date(Date.now() + 5000)); // make sure the modified time moves
    ok(pool.count() === 6, 'saving the file adds a key without a restart');

    // ---------- waiting times ----------
    const H = o => ({ get: k => o[k] });
    ok(waitSeconds(H({ 'retry-after': '90' }), '') === 90, 'retry-after header is used');
    ok(waitSeconds(H({}), 'Please try again in 7m12.5s.') === 433, 'the "try again in" message is used');
    ok(waitSeconds(H({}), 'try again in 1h2m') === 3720, 'hours and minutes are read');
    ok(waitSeconds(H({}), 'Rate limit reached for tokens per day (TPD)') === 3600, 'a daily limit with no time waits an hour');
    ok(waitSeconds(H({}), 'slow down') === 60, 'no information: wait a minute');
    ok(waitSeconds(H({ 'retry-after': '999999' }), '') === 86400, 'never longer than a day');

    // ---------- rotation ----------
    const R = (status, headers = {}) => new Response('{}', { status, headers });
    const P = () => createPool({ env: { AI_API_KEYS: 'k1,k2,k3' }, file: path.join(dir, 'none.txt'), now: () => t, warn: m => warns.push(m) });
    let p = P();
    let used = [];
    const first = await withKeys(p, async k => { used.push(k); return k === 'k1' ? R(429, { 'retry-after': '120' }) : R(200); });
    ok(first.status === 200 && used.join() === 'k1,k2', 'k1 is out of quota: the same request goes on to k2');
    used = [];
    await withKeys(p, async k => { used.push(k); return R(200); });
    ok(used.join() === 'k2', 'the next request starts with k2 (k1 is waiting), no wasted call');
    t += 121e3;
    used = [];
    await withKeys(p, async k => { used.push(k); return R(200); });
    ok(used.join() === 'k1', 'when k1 wait is over it is used again, first in the list');
    p = P(); used = [];
    await withKeys(p, async k => { used.push(k); return k === 'k1' ? R(401) : R(200); });
    t += 99e6;
    used = [];
    await withKeys(p, async k => { used.push(k); return R(200); });
    ok(used.join() === 'k2' && p.status()[0].state === 'rejected', 'a rejected (wrong or revoked) key is skipped for good, not retried');
    p = P();
    let err = null;
    try { await withKeys(p, async () => R(429, { 'retry-after': '60' })); } catch (e) { err = e; }
    ok(err && err.busy === true, 'every key out of quota: a "busy" error, not a crash');
    ok(p.status().every(s => s.state === 'waiting'), 'all keys are marked waiting');
    p = P(); used = [];
    const bad = await withKeys(p, async k => { used.push(k); return R(500); });
    ok(bad.status === 500 && used.join() === 'k1', 'a provider error (500) is not a key problem: no rotation');
    ok(warns.length > 0 && warns.every(w => !/k[123]\b|env_|file_|gsk_/.test(w.replace(/…[\w]{1,4}/g, ''))) && warns.some(w => w.includes('…k1')), 'the log shows only the last 4 characters of a key');
    ok(!JSON.stringify(P().status()).includes('"k1"'), 'status() is masked');

    // ---------- through ask(): the guide really moves to the next key ----------
    const hits = [];
    const srv = http.createServer((q, s) => {
        const auth = q.headers.authorization;
        q.resume();
        hits.push(auth);
        s.setHeader('Content-Type', 'application/json');
        if (auth === 'Bearer e2e_one' || (process.env.ALL_OUT && auth)) {
            s.statusCode = 429;
            s.setHeader('retry-after', '300');
            return s.end(JSON.stringify({ error: { message: 'Rate limit reached for tokens per day' } }));
        }
        s.end(JSON.stringify({ choices: [{ message: { content: 'Answer from ' + auth } }] }));
    });
    await new Promise(r => srv.listen(0, r));
    process.env.AI_API_KEYS = 'e2e_one,e2e_two';
    delete process.env.AI_API_KEY;
    process.env.AI_BASE_URL = 'http://127.0.0.1:' + srv.address().port;
    const { ask } = require('../server/lib/assistant');
    const { createBudget } = require('../server/lib/answer-cache');
    const G = { role: 'Welder', level: 'base', missing: ['Arc welding'], have: [] };
    const a = await ask('what should I study first for welder jobs?', [], null, G);
    ok(a.reply === 'Answer from Bearer e2e_two' && hits.join() === 'Bearer e2e_one,Bearer e2e_two', 'ask(): key one is out of quota, the student still gets an answer from key two');
    const b2 = await ask('which certificate helps a welder get hired?', [], null, G);
    ok(b2.reply === 'Answer from Bearer e2e_two' && hits.length === 3, 'ask(): the next question goes straight to key two');
    process.env.ALL_OUT = '1';
    let busy = null;
    try { await ask('how long to become a welder apprentice?', [], null, G); } catch (e) { busy = e; }
    ok(busy && busy.busy === true, 'ask(): all keys used up gives the polite busy error');
    srv.close();
    const bud = createBudget();
    let n = 0;
    while (bud.spend() && n < 5000) { n++; }
    ok(n === 1400, 'the daily allowance is 700 per key (2 keys = 1400), got ' + n);

    // ---------- keeping keys private ----------
    const has = (f, re) => re.test(fs.readFileSync(path.join(root, f), 'utf8'));
    ok(has('.gitignore', /^api-keys\/keys\.txt$/m) && has('.dockerignore', /^api-keys\/keys\.txt$/m) && has('.vercelignore', /^api-keys\/keys\.txt$/m), 'keys.txt is in .gitignore, .dockerignore and .vercelignore');
    const real = f => { try { return parseKeys(fs.readFileSync(f, 'utf8')); } catch { return []; } };
    ok(!process.env.CI || real(path.join(root, 'api-keys', 'keys.txt')).length === 0, 'CI: api-keys/keys.txt holds no key (a key that reached GitHub must be deleted and replaced)');
    ok(real(path.join(root, 'api-keys', 'keys.txt')).length === 0 || !process.env.CI, 'local keys are allowed on your own computer');

    console.log('\n' + pass + ' passed, ' + fail + ' failed');
    process.exit(fail ? 1 : 0);
})();
