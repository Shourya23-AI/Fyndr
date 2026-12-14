// Part 3: matched openings and roadmap progress.  Run:  node test/guide-progress.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
globalThis.localStorage = { getItem: k => (k.startsWith('fyndr-fbcfg') ? JSON.stringify({ cfg: { apiKey: 'YOUR_KEY' }, local: true }) : null), setItem() {}, removeItem() {} };
globalThis.document = { querySelector: () => null };
(async () => {
    const P = await import('../public/js/features/guide/guide.progress.js');
    const M = await import('../public/js/features/guide/guide.matches.js');
    const r = { phases: [{ items: [{ label: 'SQL' }] }, { items: [{ label: 'Power BI' }] }, { items: [] }] };
    const steps = P.stepsOf(r);
    assert.deepStrictEqual(steps, ['SQL', 'Power BI', P.PROJECT_STEP]);
    const p = P.cleanProgress({ role: 'Data analyst', steps, done: ['SQL', 'SQL', 5], started: 0 }, 15 * 864e5);
    assert.deepStrictEqual(p.done, ['SQL']);
    const s = P.status({ ...p, started: 1 }, steps, 10, 15 * 864e5);
    assert.deepStrictEqual([s.week, s.total, s.done, s.of, s.next], [3, 10, 1, 3, 'Power BI']);
    assert.deepStrictEqual(P.forAI(p), { done: ['SQL'], next: 'Power BI' });
    assert.strictEqual(P.forAI(null), null);
    assert.strictEqual(P.progressId('UI / UX Designer'), 'ui-ux-designer');

    const list = [{ id: 'a', title: 'Data Analyst Intern', orgName: '<b>x</b>', location: 'Pune' }, { id: 'b', title: 'Chef' }];
    // the server is the judge of which Fyndr listings fit: an empty list from it means no cards (no guessing from title words)
    assert.deepStrictEqual(M.matchOpenings(list, [], 'how do I prepare?', 'Data analyst').map(x => x.id), []);
    // with no answer from the server at all (an old reply, an offline fallback) the title words are used, still only on Fyndr's own listings
    assert.deepStrictEqual(M.matchOpenings(list, undefined, 'how do I prepare?', 'Data analyst').map(x => x.id), ['a']);
    assert.deepStrictEqual(M.matchOpenings(list, [{ id: 'b' }], 'x', '').map(x => x.id), ['b']);
    assert.strictEqual(M.matchOpenings(list, undefined, 'how do I write a resume', '').length, 0);
    const esc = v => String(v).replace(/</g, '&lt;');
    assert.strictEqual(M.matchCards([], esc), '');
    const html = M.matchCards([list[0]], esc);
    assert(html.includes('data-act="view"') && html.includes('data-act="apply"') && !html.includes('<b>x'));
    assert(!M.matchCards([{ id: 'c', title: 't', links: [{}] }], esc).includes('Apply<'));

    const { progressLine, buildMessages, cleanGuide } = require('../server/lib/assistant');
    const g = cleanGuide({ role: 'Data analyst', done: ['SQL'], next: 'Power BI' });
    assert(progressLine(g).includes('SQL') && progressLine(g).includes('Power BI'));
    const sent = buildMessages('q', [], { live: [{ id: 'secret-id', title: 'T' }], roles: [], courses: [] }, null, g)[0].content;
    assert(sent.includes('Power BI') && !sent.includes('secret-id'));
    const { cache } = require('../server/lib/answer-cache');
    const key = x => cache.keyFor({ question: 'what next', guide: { role: 'a', level: '', missing: [], ...x } });
    assert.notStrictEqual(key({}), key({ done: ['SQL'] }));
    for (const f of ['firestore.rules', 'firestore.rules.strict-phone']) {
        assert(fs.readFileSync(path.join(root, f), 'utf8').includes('match /progress/{jobId}'), f);
    }
    console.log('guide progress and matches: ok');
    process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
