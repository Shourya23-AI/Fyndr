// Part 2: resume check, profile summary, cover letter, mock interview and aptitude practice. No internet, no AI.  Run:  node test/guide-tools.test.js
globalThis.document = { querySelectorAll: () => [], getElementById: () => null, querySelector: () => null };
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('  FAIL', n)); };
const G = 'file://' + process.cwd() + '/public/js/features/';
const { roleById, ROLES, itemKeys } = await import(G + 'guide/roles.js');
const R = await import(G + 'guide/guide.resume.js');
const C = await import(G + 'guide/guide.cover.js');
const I = await import(G + 'guide/guide.interview.js');
const A = await import(G + 'guide/guide.aptitude.js');
const B = await import(G + 'guide/aptitude.bank.js');
const IB = await import(G + 'guide/interview.bank.js');
const T = await import(G + 'guide/guide.tools.js');
const { skillLabel, extractSkills } = await import(G + 'suggestions/engine.js');
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647; // the same "random" numbers every run

const analyst = roleById('data-analyst');
const RESUME = `Asha Rao
asha.rao@gmail.com | 9876543210

SKILLS
Excel, Python, Tally

ACADEMIC PROJECTS
- Worked on a sales report for my college fest
- I made a dashboard
- Responsible for cleaning data sets of customers
- Built a quiz app in Python used by 40 classmates

EDUCATION
B.Com, 2025`;

// ---------- resume ----------
ok(!R.reviewResume('too short', analyst).ok, 'a very short resume is refused with a message');
ok(!R.reviewResume(RESUME, null).ok, 'no job picked: refused');
const rv = R.reviewResume(RESUME, analyst, { experience: 'Student / Fresher' });
ok(rv.ok && rv.role === 'Data Analyst', 'a resume is reviewed against the job');
ok(rv.keywords.found.includes('Excel') && rv.keywords.missing.includes('SQL'), 'found and missing core keywords (' + rv.keywords.missing.join() + ')');
ok(rv.keywords.missing.some(k => /Power BI|BI tool/.test(k)), 'an "any one of" skill is shown with its label');
ok(rv.match.have + rv.keywords.missing.length === rv.match.total, 'match counts add up');
ok(rv.bullets.count === 4 && rv.bullets.weak.length >= 3, 'weak bullets are found (' + rv.bullets.weak.length + ')');
ok(!rv.bullets.weak.some(b => /quiz app/.test(b.text)), 'a strong bullet (action word, tool, number) is left alone');
ok(rv.rewrites.length === 3 && rv.rewrites.every(w => w.after), 'always exactly 3 rewrites');
const r1 = rv.rewrites.find(w => /sales report/.test(w.before));
ok(r1 && /^Contributed to a sales report for my college fest/.test(r1.after) && /\[/.test(r1.after), 'a rewrite keeps the student\'s own words and asks for the missing result in [brackets]');
ok(rv.rewrites.every(w => !/\d/.test(w.before) ? !/\d/.test(w.after) : true), 'a rewrite never adds a number of its own');
ok(!/I made/.test(rv.rewrites.map(w => w.after).join()), 'the first-person "I" is removed from rewrites');
const sparse = R.reviewResume('Ravi Kumar ravi@gmail.com 9000000000 B.Tech Computer Science. I like computers and want a job. '.repeat(3), analyst);
ok(sparse.ok && sparse.rewrites.length === 3 && sparse.rewrites.every(w => w.template), 'no bullets at all: 3 clearly marked patterns, not made-up facts');
ok(sparse.rewrites.every(w => /\[/.test(w.after)), 'every pattern has [brackets] to fill');
ok(rv.sections.found.join() === 'Skills,Projects,Education' && rv.sections.missing.includes('Summary') && !rv.sections.order.ok, 'sections found; a missing Summary and Projects-before-Education are flagged');
ok(rv.sections.order.suggested[0] === 'Summary', 'the suggested order starts with the summary');
const good = R.reviewResume('PROFILE\nB.Com student.\nEDUCATION\nB.Com\nSKILLS\nExcel, SQL\nPROJECTS\n- Built a report in Excel used by 12 people\n- Analysed 3 datasets with SQL to find trends\nExtra text so there are enough words here for review ok', analyst, { experience: 'Student / Fresher' });
ok(good.sections.order.ok, 'Education then Skills is accepted for a fresher');
const exp = R.reviewResume('Summary\nAnalyst.\nProjects\n- Built a SQL report used by 5 teams\nExperience\n- Analysed sales data with SQL weekly for 2 years at a firm\nSkills\nSQL Excel Python and many other tools listed here', analyst, { experience: '3–5 years' });
ok(!exp.sections.order.ok && exp.sections.order.issues.some(i => /Projects comes before Experience/.test(i)), 'someone with experience is told to lead with experience');
ok(rv.notes.length === 0 || rv.notes.every(n => typeof n === 'string'), 'notes are plain sentences');
ok(R.reviewResume('Hello world '.repeat(40), analyst).notes.some(n => /email/i.test(n)) && R.reviewResume('Hello world '.repeat(40), analyst).notes.some(n => /phone/i.test(n)), 'missing email and phone are pointed out');
ok(R.reviewResume('I am a hard-working team player and passionate fresher. '.repeat(8), analyst).notes.some(n => /empty phrases/.test(n)), 'empty buzzwords are called out');
ok(R.reviewResume('x '.repeat(20000), analyst).words <= 4100, 'a huge paste is cut to the limit');

// profile summary
const ps = R.profileSummary({ qualification: "Bachelor's", field: 'Commerce', skills: ['Tally', 'Excel', 'SQL'], experience: 'Student / Fresher' }, analyst);
ok(ps.lines.length === 3 && ps.text.split('\n').length === 3, 'the summary is exactly 3 lines');
ok(/Commerce/.test(ps.lines[0]) && /Data Analyst/.test(ps.lines[0]) && /SQL/.test(ps.lines[1]) && ps.lines[1].indexOf('Excel') < ps.lines[1].indexOf('Tally'), 'it uses the profile, and lists skills the job wants first');
ok(ps.placeholders === 1 && /\[Add one project/.test(ps.lines[2]), 'no project in the profile: a [placeholder], not an invented one');
const e = R.profileSummary({}, null);
ok(e.lines.length === 3 && e.placeholders >= 3, 'an empty profile gives placeholders, no made-up facts');
const noInvent = R.profileSummary({ qualification: 'Diploma', field: 'Mechanical', skills: ['CAD'], experience: '1–3 years', jobs: [{ role: 'Trainee', org: 'ABC Works' }] }, roleById('mechanical-engineer'));
ok(/1–3 years of experience/.test(noInvent.lines[1]) && /Trainee at ABC Works/.test(noInvent.lines[2]) && noInvent.placeholders === 0, 'experience and the latest job come from the profile only');

// ---------- cover letter ----------
const prof = { qualification: "Bachelor's", field: 'Commerce', skills: ['Excel', 'SQL'], experience: 'Student / Fresher' };
const cl = C.coverLetter({ profile: prof, role: analyst, listing: 'We need SQL, Power BI, Tableau and Excel. Python is a plus.', name: 'Asha Rao', company: 'Acme Ltd' });
ok(cl.words < 200 && cl.text.includes('Acme Ltd') && cl.text.includes('Asha Rao') && cl.text.includes('Data Analyst'), 'the letter is under 200 words and names the company, role and student');
ok(cl.matched.join() === 'SQL,Excel' || cl.matched.slice().sort().join() === 'Excel,SQL', 'only listing skills the profile has are claimed (' + cl.matched.join() + ')');
ok(!/Power BI|Tableau|Python/.test(cl.text) && cl.gaps.some(g => /Power BI|Tableau|Python/.test(g)), 'a listed skill the student lacks is NOT claimed; it is shown as a gap');
ok(cl.placeholders.some(p => /one real reason/.test(p)) && cl.placeholders.some(p => /Your phone/.test(p)), 'missing facts are [placeholders]');
ok(/I am a fresher and I have \[/.test(cl.text), 'no experience in the profile: it says fresher and asks for a real project, it does not invent one');
const none = C.coverLetter({ profile: {}, role: null });
ok(none.text.includes('[Role title]') && none.text.includes('[Company name]') && none.text.includes('[Your name]') && none.text.includes('Hiring Manager'), 'an empty profile and no role: every missing fact is a placeholder');
const big = C.coverLetter({ profile: { qualification: 'x'.repeat(200), field: 'y'.repeat(200), skills: ['SQL', 'Excel', 'Python', 'Tally', 'Power BI'], experience: '5+ years', jobs: [{ role: 'r'.repeat(300), org: 'o'.repeat(300) }] }, role: analyst, company: 'C'.repeat(300), manager: 'M'.repeat(300), roleTitle: 'T'.repeat(300), name: 'N'.repeat(300), listing: 'SQL Excel Python Power BI '.repeat(100) });
ok(big.words < 200, 'even with the longest inputs the letter stays under 200 words (' + big.words + ')');
const hostile = C.coverLetter({ profile: prof, role: analyst, company: 'Evil <img src=x onerror=alert(1)> [fake]', name: 'A [B]' });
ok(!/[<>]/.test(hostile.text) && !/\[fake\]|\[B\]/.test(hostile.text), '< > and brackets typed by the student cannot break the letter or fake a placeholder');
ok(C.coverLetter({ profile: { skills: ['Excel'], experience: '1–3 years' }, role: analyst }).text.includes('1–3 years of work experience'), 'experience comes from the profile');

// ---------- mock interview ----------
let every = true, skillsOk = true;
for (const r of ROLES) {
    const qs = I.pickQuestions(r, 5, seeded(3));
    const keys = new Set([...r.must, ...r.nice].flatMap(itemKeys));
    every = every && qs.length === 5 && qs[0].kind === 'intro' && new Set(qs.map(q => q.topic)).size === 5 && qs.every(q => q.q && q.points.length >= 3 && q.tip);
    skillsOk = skillsOk && qs.filter(q => q.kind === 'skill').every(q => keys.has(q.id.slice(6)));
}
ok(every, 'every built-in job gets 5 different questions, starting with "Tell me about yourself"');
ok(skillsOk, 'skill questions only come from the skills of that job');
ok(I.pickQuestions(null, 5, seeded(1)).length === 5, 'no job: general questions');
ok(I.pickQuestions(analyst, 5, seeded(1)).map(q => q.id).join() === I.pickQuestions(analyst, 5, seeded(1)).map(q => q.id).join(), 'the same seed gives the same questions');
ok(new Set(Array.from({ length: 12 }, (_, i) => I.pickQuestions(analyst, 5, seeded(i + 1)).map(q => q.id).join())).size > 3, 'different runs give a different mix');
ok(I.pickQuestions(roleById('data-analyst'), 5, seeded(2)).some(q => q.kind === 'skill'), 'a data analyst gets questions on SQL, Excel and similar');
const sqlQ = IB.SKILL.sql;
const strong = 'WHERE filters rows before grouping, for example only the sales of one region. GROUP BY groups rows so I can count or sum them, like total sales per product. A JOIN combines two tables using a common key. In my project I used all three to build a report for 40 students.';
const gs = I.gradeAnswer(sqlQ, strong);
ok(gs.score >= 4 && gs.good.length >= 3 && gs.covered.length === 3, 'a complete answer with an example scores 4 or 5 (' + gs.score + ')');
ok(I.gradeAnswer(sqlQ, '').score === 1 && I.gradeAnswer(sqlQ, 'I do not know').score === 1 && I.gradeAnswer(sqlQ, null).score === 1, 'an empty or one-line answer scores 1');
ok(I.gradeAnswer(sqlQ, '').add.length >= 2, 'a weak answer says what to add');
const stuff = I.gradeAnswer(sqlQ, 'where group by join where group by join where group by join');
ok(stuff.score <= 3, 'keyword stuffing with no explanation cannot reach a top score (' + stuff.score + ')');
ok(I.gradeAnswer(sqlQ, 'blah '.repeat(300)).score <= 2, 'a long answer with nothing relevant scores low');
ok(I.gradeAnswer(sqlQ, 'WHERE filter rows. ' + 'I think it is useful because it is good. '.repeat(10)).add.some(a => /example/.test(a)), 'no example: it asks for one');
const sm = I.summarise([{ topic: 'SQL', score: 4 }, { topic: 'Teamwork', score: 2 }, { topic: 'Pressure', score: 0 }, { topic: 'Goals', score: 5 }]);
ok(sm.answered === 3 && sm.skipped === 1 && sm.average === 3.7 && sm.best === 'Goals' && sm.worst === 'Teamwork' && sm.practise.join() === 'Teamwork' && sm.level === 'Good', 'the summary ignores skipped questions (' + sm.average + ' ' + sm.level + ')');
ok(I.summarise([]).level === 'No answers yet' && I.summarise([{ topic: 'a', score: 0 }]).answered === 0, 'an empty or all-skipped round does not crash');
let bankOk = true;
for (const q of [IB.INTRO, ...IB.GENERAL, ...Object.values(IB.AREA), ...Object.values(IB.SKILL)]) {
    bankOk = bankOk && q.topic && q.q && q.tip && q.points.length >= 3 && q.points.every(p => p.label && p.any.length >= 3);
}
ok(bankOk, 'every bank question has a topic, a tip and 3 or more points with 3 or more keywords');
ok(Object.keys(IB.SKILL).every(k => skillLabel(k) !== k || k === 'rest api'), 'every skill key in the bank is a real skill key');
const allKeys = new Set(ROLES.flatMap(r => [...r.must, ...r.nice].flatMap(itemKeys)));
ok([...allKeys].filter(k => IB.SKILL[k]).length >= 40, 'the bank covers most skills the jobs use (' + [...allKeys].filter(k => IB.SKILL[k]).length + ' of ' + allKeys.size + ')');

// ---------- aptitude ----------
const all = Object.values(B.BANK).flat();
ok(all.length === 24 && Object.values(B.BANK).every(a => a.length === 8) && new Set(all.map(q => q.id)).size === 24, '8 questions each for numbers, logic and verbal');
ok(all.every(q => q.options.length === 4 && new Set(q.options).size === 4 && q.answer >= 0 && q.answer <= 3 && q.why.length > 15), 'every question has 4 different options, a valid answer and an explanation');
const num = s => parseFloat(String(s).replace(/[^\d.]/g, ''));
const by = id => all.find(q => q.id === id);
const right = id => by(id).options[by(id).answer];
const calc = { n1: 800 / 0.8, n2: 300 / (120 / 2), n3: 5 * (64 / 8), n4: 5000 * 8 * 3 / 100, n5: (5 * 20 - 30) / 4, n6: Math.round(100 / (1 / 10 + 1 / 15)) / 100, n7: .15 * 240, n8: (500 - 400) / 400 * 100, l1: 30 + 12, l5: 3, l7: 27 + 11, v8: 12 * 500 - 5000 };
ok(Object.entries(calc).every(([id, v]) => num(right(id)) === v), 'the numeric answers match a fresh calculation (' + Object.entries(calc).filter(([id, v]) => num(right(id)) !== v).map(x => x[0]).join() + ')');
const letters = w => [...w].map(c => c.charCodeAt(0) - 64).join('-');
ok(right('l4') === letters('DOG') && by('l4').q.includes(letters('CAT')), 'the letter-code question is consistent (DOG = ' + letters('DOG') + ')');
ok(right('l8') === ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][10 % 7], 'the day-of-the-week answer is right');
const pk = A.pickAptitude('logic', 5, seeded(5));
ok(pk.length === 5 && pk.every(q => q.kind === 'logic' && B.BANK.logic.find(o => o.id === q.id).options[B.BANK.logic.find(o => o.id === q.id).answer] === q.options[q.answer]), 'after shuffling the options the right answer is still marked');
const mixed = A.pickAptitude('mixed', 5, seeded(9));
ok(mixed.length === 5 && new Set(mixed.map(q => q.kind)).size === 3 && new Set(mixed.map(q => q.id)).size === 5, 'a mixed round has 5 different questions from all 3 topics');
ok(new Set(Array.from({ length: 30 }, (_, i) => A.pickAptitude('numbers', 1, seeded(i + 1))[0].answer)).size > 1, 'the right answer is not always in the same place');
ok(A.checkChoice(pk[0], pk[0].answer).correct && !A.checkChoice(pk[0], (pk[0].answer + 1) % 4).correct, 'checking a choice');
const as = A.aptitudeSummary([{ kind: 'numbers', correct: true }, { kind: 'numbers', correct: false }, { kind: 'logic', correct: true }, { kind: 'verbal', correct: false }]);
ok(as.score === 2 && as.total === 4 && as.weak.join() === 'Numbers,Verbal' && as.by.length === 3, 'the aptitude summary and weak topics');

// ---------- the screens: user text is escaped ----------
const evil = R.reviewResume('Projects\n- Worked on <script>alert(1)</script> and <img src=x onerror=alert(2)> thing for the college\nSkills\nExcel Python plus more words to reach the limit so this is checked fine ok', analyst, {});
const html = T.reviewHtml(evil, R.profileSummary({ skills: ['<b>x</b>'] }, analyst));
ok(!/<script|<img|<b>x/.test(html) && /&lt;script/.test(html), 'a resume with HTML in it cannot inject markup into the result');
ok(/Resume check: Data Analyst/.test(html) && /3 rewrites/.test(html) && /profile summary/.test(html) && /not sent|Nothing you type/.test(html), 'the result shows the review, the 3 rewrites, the summary and the privacy line');
ok(!/<script|<img/.test(T.coverHtml(hostile)) && /Fill these before you send it/.test(T.coverHtml(cl)), 'the cover letter screen is escaped and lists the placeholders');
ok(/data-form="guide-resume"/.test(T.resumeForm(analyst)) && /type="file" accept="\.txt,text\/plain"/.test(T.resumeForm(analyst)) && /selected/.test(T.resumeForm(analyst)), 'the resume form takes pasted text or a .txt file and preselects the job');
ok(/data-form="guide-cover"/.test(T.coverForm(analyst)), 'the cover letter form');
ok(T.toolChips(false).length === 2 && T.toolChips(true).length === 5, 'aptitude and scam check are offered before a job is chosen; resume, cover letter and mock interview after');

// ---------- the flows, in a fake chat ----------
const mk = (role = analyst) => {
    const log = { put: [], say: [], chips: [] };
    const g = { role, me: { name: 'Asha Rao' }, p: { qualification: "Bachelor's", field: 'Commerce', skills: ['Excel'], experience: 'Student / Fresher' }, step: 'more' };
    const kit = { g, put: (w, h) => log.put.push(h), say: async (id, ...a) => log.say.push(a.join(' ')), ask: (s, ph, c = []) => { g.step = s; log.chips = c; }, alive: () => true };
    return { kit, g, log };
};
{
    const { kit, g, log } = mk();
    await T.pick(kit, 1, 'x', 't-mock');
    ok(g.tool.qs.length === 5 && /Question 1 of 5/.test(log.put.at(-1)) && g.step === 't-mock', 'mock interview: it asks question 1 of 5 and waits for a typed answer');
    await T.step(kit, 1, 'I am a B.Com student who learned Excel and built a sales report in my project. I want a data analyst role.', 't-mock');
    ok(/\/ 5/.test(log.put.at(-1)) && /What to add|What was good/.test(log.put.at(-1)) && log.chips[0][0] === 'Next question' && log.chips[0][2] === 't-next', 'after an answer: score out of 5, what was good, what to add, and a Next button');
    await T.step(kit, 1, 'typed instead of tapping', 't-next');
    ok(/tap one of the buttons/.test(log.say.at(-1)) && log.chips[0][0] === 'Next question' && g.tool.results.length === 1, 'typing while buttons show brings the buttons back and is not graded');
    for (let i = 0; i < 4; i++) {
        await T.pick(kit, 1, 'x', 't-next');
        i === 1 ? await T.pick(kit, 1, 'x', 't-skip') : await T.step(kit, 1, 'In my project I used the tool for 3 weeks and the result was good for the team.', 't-mock');
    }
    await T.pick(kit, 1, 'x', 't-next');
    ok(log.put.at(-1).includes('Mock interview summary') && g.tool === null, 'after 5 questions the summary is shown');
    ok(/skipped/.test(log.put.at(-1)) && /Strongest|Practise/.test(log.put.at(-1)) && log.chips.some(c => c[2] === 't-mock'), 'the summary lists scores, skipped questions, and offers to practise again');
}
{
    const { kit, g, log } = mk();
    await T.pick(kit, 1, 'x', 't-mock');
    await T.pick(kit, 1, 'x', 't-stop');
    ok(log.put.at(-1).includes('Mock interview summary') && /No answers yet|\u2013/.test(log.put.at(-1)), 'stopping at once shows an empty summary without crashing');
}
{
    const { kit, g, log } = mk(null);
    await T.pick(kit, 1, 'x', 't-apt');
    ok(log.chips.map(c => c[2]).join() === 't-aptk,t-aptk,t-aptk,t-aptk' && g.step === 't-apt', 'aptitude: pick a topic (works with no job)');
    await T.pick(kit, 1, 'numbers', 't-aptk');
    let right = 0;
    for (let i = 0; i < 5; i++) {
        const q = g.tool.qs[i];
        ok(log.chips.length === 4 && log.chips.every(c => c[2] === 't-opt') && /Question \d of 5/.test(log.put.at(-1)), 'aptitude: question ' + (i + 1) + ' with 4 option buttons');
        await T.pick(kit, 1, String(i % 2 ? q.answer : (q.answer + 1) % 4), 't-opt');
        right += i % 2 ? 1 : 0;
        ok(/Correct|Not quite/.test(log.put.at(-1)) && (i % 2 ? /Correct/ : /The answer is/).test(log.put.at(-1)), 'aptitude: the answer and explanation are shown');
        await T.pick(kit, 1, 'x', 't-next');
    }
    ok(log.put.at(-1).includes('Aptitude practice result') && log.put.at(-1).includes(right + ' / 5'), 'aptitude: the final score (' + right + ' / 5)');
}
{
    const { kit, log } = mk();
    await T.pick(kit, 1, 'x', 't-resume');
    ok(/data-form="guide-resume"/.test(log.put.at(-1)), 'the resume form appears in the chat');
    await T.form(kit, 'resume', { role: 'data-analyst', text: RESUME });
    ok(/Resume check: Data Analyst/.test(log.put.at(-1)), 'submitting it shows the review');
    await T.form(kit, 'resume', { role: 'software-developer', text: RESUME });
    ok(/Resume check: Software Developer/.test(log.put.at(-1)), 'the student can pick another job in the form');
    let msg = '';
    try { await T.form(kit, 'resume', { role: 'data-analyst', text: 'hi' }); } catch (x) { msg = x.message; }
    ok(/Paste more/.test(msg), 'a too-short paste shows a friendly error under the form');
    await T.form(kit, 'cover', { role: 'data-analyst', company: 'Acme', manager: '', listing: '' });
    ok(/Your cover letter draft/.test(log.put.at(-1)) && /Asha Rao/.test(log.put.at(-1)) && /Acme/.test(log.put.at(-1)), 'the cover letter uses the student\'s name locally');
}

// ---------- nothing here may call the network or the AI ----------
const fs = await import('node:fs');
const src = ['guide.tools.js', 'guide.resume.js', 'guide.cover.js', 'guide.interview.js', 'guide.aptitude.js'].map(f => fs.readFileSync('public/js/features/guide/' + f, 'utf8')).join('\n');
ok(!/fetch\(|XMLHttpRequest|sendBeacon|askGuide|\/api\//.test(src), 'the practice tools never call the network or the AI (nothing typed leaves the browser)');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
