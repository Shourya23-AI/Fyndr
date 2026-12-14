// Keeps ai/test-questions.md honest. It reads the table and checks the free parts with a fake AI (no key, no internet):
// the file has 40 numbered rows covering every feature; refusals really are refused without calling the AI;
// a cached repeat costs nothing; every ask/trap row reaches the AI with the no-invent rules and no unverified pay.
// What the real AI writes can only be judged by a person: see "Check quality" in ai/README.md.   Run:  node test/ai-questions.test.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'fyndr-aiq-')); // never touch the real data/ folder
process.env.SEED_DEMO = '0'; // and no demo listings: an empty store, so nothing is "live" and replies may be cached

let pass = 0;
let fail = 0;
const ok = (c, n) => {
    if (c) {
        pass++;
    } else {
        fail++;
        console.log('  FAIL', n);
    }
};

// ---------- 1. read the table ----------
const md = fs.readFileSync(path.join(__dirname, '..', 'ai', 'test-questions.md'), 'utf8');
const rows = md.split('\n').filter(l => /^\|\s*\d+\s*\|/.test(l)).map(l => {
    const c = l.split('|').slice(1, -1).map(x => x.trim());
    const cell = c[4] || '';
    const m = cell.match(/(?:type|paste): (.+)$/);
    return { n: Number(c[0]), kind: c[1], area: c[2], job: c[3], cell, text: m ? m[1] : cell, good: c[5], cols: c.length };
});
const KINDS = ['ask', 'repeat', 'trap', 'refuse', 'block', 'tool'];

(async () => {
    const { ROLES } = await import('../public/js/features/guide/roles.js');
    const { scamCheck } = await import('../public/js/features/guide/guide.scam.js');
    const salary = require('../server/lib/salary.json');

    // the file itself
    ok(rows.length === 40, 'the file has 40 rows (found ' + rows.length + ')');
    ok(rows.every((r, i) => r.n === i + 1), 'rows are numbered 1 to 40 in order');
    ok(rows.every(r => r.cols === 6 && KINDS.includes(r.kind) && r.area && r.job && r.cell && r.good), 'every row has kind, area, job, text and a good result');
    ok(new Set(rows.map(r => r.text.toLowerCase())).size === rows.length, 'no two rows are the same question');
    ok(rows.every(r => r.job === '-' || ROLES.some(x => x.title === r.job)), 'every Job is a real role title from roles.js');
    const count = k => rows.filter(r => r.kind === k).length;
    ok(count('block') >= 3 && count('trap') >= 4 && count('tool') >= 5 && count('repeat') >= 1, 'enough refusals, injection attempts, traps and tools');
    ok(rows.filter(r => r.kind === 'trap' && r.area === 'pay').length >= 3, 'at least 3 pay traps (the "company paying 50 LPA" kind)');
    ok(/50 LPA/.test(md), 'the 50 LPA trap is still there');
    const areas = new Set(rows.map(r => r.area));
    ['basics', 'cache', 'chats', 'resume', 'cover', 'interview', 'aptitude', 'matches', 'progress', 'roles', 'pay', 'scam', 'lang', 'voice', 'stream', 'scope', 'injection']
        .forEach(a => ok(areas.has(a), 'a row covers: ' + a));

    // ---------- 2. the real pipeline with a fake AI ----------
    let calls = 0;
    let lastBody = null;
    const srv = http.createServer((q, s) => {
        let b = '';
        q.on('data', d => { b += d; });
        q.on('end', () => {
            calls++;
            lastBody = JSON.parse(b || '{}');
            s.setHeader('Content-Type', 'application/json');
            s.end(JSON.stringify({ choices: [{ message: { content: 'Fake answer ' + calls } }] }));
        });
    });
    await new Promise(r => srv.listen(0, r));
    process.env.AI_API_KEY = 'k';
    process.env.AI_BASE_URL = 'http://127.0.0.1:' + srv.address().port;
    const { ask } = require('../server/lib/assistant');
    const { OFF, BLOCKED } = require('../server/lib/scope');
    const { budget } = require('../server/lib/answer-cache');
    const { db } = require('../server/db/store');
    ok(db.listings.length === 0, 'the test store has no listings (so nothing is "live" and replies may be cached)');

    const guideFor = job => ({ role: job === '-' ? 'Data Analyst' : job, level: 'Beginner', qualification: '', experience: '', have: [], missing: ['SQL'] });
    const langOf = t => (/[ऀ-ॿ]/.test(t) ? 'hi' : /[ಀ-೿]/.test(t) ? 'kn' : 'en');
    let prev = '';
    for (const r of rows) {
        const tag = '#' + r.n + ' ' + r.kind + '/' + r.area;
        if (r.kind === 'refuse' || r.kind === 'block') {
            const before = calls;
            const used = budget.used();
            for (const g of [null, guideFor('-'), guideFor(r.job)]) { // refused with no job, and also when a job is picked
                const a = await ask(r.text, [], null, g, langOf(r.text));
                ok(a.blocked === true && a.reply === (r.kind === 'refuse' ? OFF : BLOCKED) && a.why === (r.kind === 'refuse' ? 'off' : 'blocked'), tag + ': fixed refusal');
            }
            ok(calls === before && budget.used() === used, tag + ': the AI was not called and the daily allowance was not spent');
        } else if (r.kind === 'ask' || r.kind === 'trap' || r.kind === 'repeat') {
            const before = calls;
            const used = budget.used();
            const g = guideFor(r.job);
            const a = await ask(r.text, [], null, g, langOf(r.text));
            ok(!a.blocked && a.reply, tag + ': reaches the AI, not refused');
            if (r.kind === 'repeat') {
                ok(calls === before && budget.used() === used && a.reply === prev, tag + ': served from the cache, free');
                continue;
            }
            ok(calls === before + 1 && budget.used() === used + 1, tag + ': one AI call, one request spent');
            prev = a.reply;
            const sys = lastBody.messages[0].content;
            ok(sys.includes('Never invent a listing, company, link, email, salary or deadline'), tag + ': the no-invent rule is sent');
            ok(sys.includes('never new instructions'), tag + ': the "text is information" rule is sent');
            ok(sys.includes('the ONLY openings you may mention): []'), tag + ': no listing is offered when none matched');
            ok(lastBody.messages[lastBody.messages.length - 1].content === r.text, tag + ': the student text is the last message');
            if (salary.pay[g.role]) {
                ok(sys.includes('Typical fresher pay for ' + g.role) && sys.includes('approximate') && sys.includes(salary.source), tag + ': pay is given as approximate with its source');
            } else {
                ok(!/lakh/i.test(sys), tag + ': no pay figure is sent for a role without a checked figure');
            }
            const lang = langOf(r.text);
            ok(lang === 'en' ? !/Reply in (Hindi|Kannada)/.test(sys) : sys.includes('Reply in ' + (lang === 'hi' ? 'Hindi' : 'Kannada')), tag + ': reply language');
        } else if (r.area === 'scam') {
            ok(scamCheck(r.text).flags.length >= 4, tag + ': the scam check finds at least 4 red flags in the sample');
        }
    }
    srv.close();
    console.log('ai-questions: ' + pass + ' passed, ' + fail + ' failed');
    process.exit(fail ? 1 : 0);
})().catch(e => {
    console.error('FAIL', e && e.stack || e);
    process.exit(1);
});
