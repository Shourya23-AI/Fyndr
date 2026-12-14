// The soft grounding check and the smarter listing matching. No internet.  Run:  node test/ground.test.js
const { ground, NOTE_SITES, NOTE_NONE } = require('../server/lib/ground');
const { searchWords, pickLive } = require('../server/lib/match');
let pass = 0;
let fail = 0;
const ok = (c, n) => (c ? pass++ : (fail++, console.log('  FAIL', n)));

// grounding: only ever adds a note, never removes or replaces the answer
let r = ground('Start with SQL, then build two projects.', { live: [], open: true });
ok(r.note === '' && r.reply === 'Start with SQL, then build two projects.', 'a normal advice answer is left alone');
r = ground('You can also look on Naukri or LinkedIn for roles.', { live: [], open: true });
ok(r.note === NOTE_SITES && r.reply.startsWith('You can also look on Naukri'), 'other job sites: the answer is kept and one note is added');
r = ground('Acme is hiring analysts right now.', { live: [], open: true });
ok(r.note === NOTE_NONE, 'a claim of openings when Fyndr has none gets a soft note');
r = ground('Acme is hiring analysts right now.', { live: [{ title: 'Analyst', org: 'Acme' }], open: true });
ok(r.note === '', 'a claim is fine when Fyndr does have matching listings');
r = ground('Many people use LinkedIn to network.', { live: [{ title: 'Analyst', org: 'Acme' }], open: false });
ok(r.note === NOTE_SITES, 'pointing to another site is noted even when listings exist');

// matching: short forms, spellings and plurals
const rows = [{ id: 'a', status: 'approved', title: 'Software Developer Intern', orgName: 'Acme', location: 'Bengaluru', type: 'Internship', created: new Date().toISOString() },
    { id: 'b', status: 'approved', title: 'Sales Executive', orgName: 'Said Co', location: 'Pune', type: 'Job', created: new Date().toISOString() }];
const live = q => pickLive(rows, () => false, searchWords(q, [], null, null)).map(x => x.id).join();
ok(live('dev intern in BLR') === 'a', '"dev intern in BLR" finds the Bengaluru developer internship');
ok(live('interning in bangalore') === 'a', '"interning in bangalore" finds it too');
ok(live('AI roles') === '', 'a short word like "ai" does not match inside "said"');
console.log('ground: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
