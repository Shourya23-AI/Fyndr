// Resume check and profile summary for the career guide. Pure functions: no DOM, no network, no AI.
// The resume text is read in the browser and never sent anywhere (it holds a name, email and phone). Nothing here invents a fact:
// every rewrite keeps the student's own words and leaves [square brackets] where a real detail (a number, a tool, a result) is missing.
import { extractSkills, skillLabel } from '../suggestions/engine.js';
import { itemKeys } from './roles.js';

export const RESUME_MAX = 8000;
const words = s => (String(s).match(/\S+/g) || []).length;
const oneLine = (s, n) => String(s ?? '').replace(/\s+/g, ' ').replace(/[[\]]/g, '').trim().slice(0, n);
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const label = x => (typeof x === 'string' ? skillLabel(x) : x.label);

// ---------- sections ----------
const HEADINGS = [
    ['summary', /^(professional |career |personal )?(summary|profile|objective)$|^about( me)?$|^career objective$/],
    ['skills', /^(technical |key |core |it )?skills?( summary| set)?$|^technologies$|^tools( (and|&) technologies)?$|^core competenc(y|ies)$|^technical proficiency$/],
    ['projects', /^(academic |personal |key |major |mini )?projects?( work| experience)?$/],
    ['experience', /^(work |professional |industrial )?(experience|history)$|^internships?( experience)?$|^employment( history)?$|^work experience$/],
    ['education', /^(education|educational (qualifications?|background)|academic (background|qualifications?|profile)|qualifications?|academics)$/],
    ['certifications', /^(certifications?|certificates?|courses|licen[cs]es?|achievements?|awards?|certifications? (and|&) .*|achievements? (and|&) .*)$/]
];
const NAMES = { summary: 'Summary', skills: 'Skills', projects: 'Projects', experience: 'Experience / internships', education: 'Education', certifications: 'Certifications' };
const headingOf = line => {
    const t = line.toLowerCase().replace(/[:\-\u2013\u2014_=*#|]+$/g, '').replace(/^[#*\s\-\u2022]+/, '').trim();
    if (!t || t.length > 40) {
        return '';
    }
    const h = HEADINGS.find(([, re]) => re.test(t));
    return h ? h[0] : '';
};
// The order worth using. Equal numbers may come in either order. A fresher shows education near the top; someone with experience leads with it.
const RANK_FRESHER = { summary: 0, education: 1, skills: 1, projects: 2, experience: 3, certifications: 4 };
const RANK_EXPERIENCED = { summary: 0, skills: 1, experience: 2, projects: 3, education: 4, certifications: 5 };
export const isFresher = exp => !exp || /student|fresher|^0|0.?1\s*year/i.test(String(exp));

// ---------- bullets ----------
const BULLET = /^\s*[-\u2022*\u2013\u00B7\u25AA\u25CF\u25E6\u2192>]+\s+/;
const WEAK = /^(responsible for|responsibilities (?:include|included|were)|worked (?:on|with|as|in)|working (?:on|with)|helped(?: to| with| in)?|helping|involved in|assisted(?: in| with| the)?|duties (?:include|included|were)|tasked with|handled|participated in|was part of|part of|have worked(?: on| with)?|made|did|doing)\b/i;
const FIRST_PERSON = /^(i|my)\b|\b(i am|i was|i have|i worked|i did|i made)\b/i;
const BUZZ = /\b(hard[- ]?working|team player|passionate|dynamic|self[- ]motivated|go[- ]getter|results?[- ]oriented|detail[- ]oriented|fast learner|quick learner|think out of the box)\b/gi;
// opener -> a neutral stronger verb. (No guessing what the person built: "Contributed to" is true for "worked on".)
const VERBS = [[/^responsible for/i, 'Managed'], [/^responsibilities (?:include|included|were)/i, 'Handled'], [/^(?:worked|working) (?:on|in)/i, 'Contributed to'], [/^(?:worked|working) with/i, 'Worked with'], [/^worked as/i, 'Worked as'],
    [/^(?:helped|helping)(?: to| with| in)?/i, 'Supported'], [/^involved in/i, 'Contributed to'], [/^assisted(?: in| with| the)?/i, 'Supported'], [/^duties (?:include|included|were)/i, 'Handled'], [/^tasked with/i, 'Completed'],
    [/^handled/i, 'Managed'], [/^participated in/i, 'Contributed to'], [/^(?:was )?part of/i, 'Contributed to'], [/^have worked(?: on| with)?/i, 'Worked on'], [/^made/i, 'Created'], [/^(?:did|doing)/i, 'Completed']];

function analyseLines(text) {
    const lines = String(text).replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    const found = [];
    const bullets = [];
    let section = '';
    for (const line of lines) {
        const h = headingOf(line);
        if (h) {
            found.includes(h) || found.push(h);
            section = h;
            continue;
        }
        const marked = BULLET.test(line);
        const body = line.replace(BULLET, '').trim();
        const n = words(body);
        const contact = /@|https?:\/\/|www\.|\+?\d[\d\s-]{8,}\d/.test(body);
        if (!contact && n >= 3 && (marked || (['projects', 'experience'].includes(section) && n >= 5)) && section !== 'education' && section !== 'skills' && section !== 'certifications') {
            bullets.push({ text: body.slice(0, 300), section });
        }
    }
    return { found, bullets };
}

function problems(b) {
    const t = b.text;
    const why = [];
    let score = 0;
    if (WEAK.test(t)) {
        why.push('starts with a weak phrase'), score += 2;
    }
    if (FIRST_PERSON.test(t)) {
        why.push('uses "I" or "my" (resume bullets start with an action word)'), score += 1;
    }
    if (words(t) < 5) {
        why.push('very short: say what you did, with what, and the result'), score += 1;
    }
    if (words(t) > 35) {
        why.push('long: split it into two bullets'), score += 1;
    }
    if (!/\d/.test(t)) {
        why.push('no number or result'), score += 1;
    }
    return { why, score };
}

function rewrite(text, why, tools) {
    let t = text.replace(/^(i|my)\s+/i, '').replace(/^(am|was|have|had)\s+/i, '').trim();
    const v = VERBS.find(([re]) => re.test(t));
    if (v) {
        t = v[1] + t.replace(v[0], '');
    }
    t = t.charAt(0).toUpperCase() + t.slice(1);
    t = t.replace(/[.;,\s]+$/, '');
    if (words(text) < 5) {
        return t + ' [what you did, which tool you used, and the result]';
    }
    if (!tools.length) {
        t += ' using [tool or skill]';
    }
    if (!/\d/.test(text)) {
        t += ' [add the result: how many, how much, or how fast]';
    }
    return t + '.';
}

// ---------- the review ----------
// -> { ok: false, error } or { ok: true, role, words, match, keywords, sections, bullets, rewrites, notes }
export function reviewResume(raw, role, profile = {}) {
    const text = String(raw ?? '').slice(0, RESUME_MAX);
    if (words(text) < 25) {
        return { ok: false, error: 'Paste more of your resume (at least a few lines) so I can check it against the job.' };
    }
    if (!role) {
        return { ok: false, error: 'Pick the job you are applying for first.' };
    }
    const fresher = isFresher(profile && profile.experience);
    const have = new Set(extractSkills(text));
    const covered = x => itemKeys(x).some(k => have.has(k));
    const mustHave = role.must.filter(covered);
    const mustMissing = role.must.filter(x => !covered(x));
    const niceMissing = role.nice.filter(x => !covered(x)).slice(0, 5);
    const { found, bullets } = analyseLines(text);

    // order of sections
    const rank = fresher ? RANK_FRESHER : RANK_EXPERIENCED;
    const issues = [];
    for (let i = 0; i < found.length; i++) {
        for (let j = i + 1; j < found.length; j++) {
            rank[found[i]] > rank[found[j]] && issues.push(`${NAMES[found[i]]} comes before ${NAMES[found[j]]}.`);
        }
    }
    const missingSections = ['summary', 'skills', fresher ? 'projects' : 'experience', 'education'].filter(s => !found.includes(s));
    const suggested = [...new Set([...found, ...missingSections])].sort((a, b) => rank[a] - rank[b]).map(s => NAMES[s]);

    // weak bullets and rewrites
    const scored = bullets.map(b => ({ ...b, ...problems(b) })).filter(b => b.score > 0).sort((a, b) => b.score - a.score);
    const weak = scored.filter(b => b.score >= 2).slice(0, 6);
    const rewrites = scored.slice(0, 3).map(b => ({ before: b.text, after: rewrite(b.text, b.why, extractSkills(b.text)), why: b.why }));
    const first = role.must.map(x => (typeof x === 'string' ? x : x.any[0]));
    const templates = [
        `Built [what you made] using ${skillLabel(first[0] || 'a tool you know')} to [solve what problem], used by [how many people].`,
        'Completed [task or project] in [time], which [result: saved time, improved marks, or helped N people].',
        `Practised ${skillLabel(first[1] || first[0] || 'a skill')} through [course or project name] and [what you made with it].`
    ];
    while (rewrites.length < 3) {
        rewrites.push({ before: '', after: templates[rewrites.length], why: ['pattern to copy: fill every [bracket] with a real fact, and skip it if it is not true for you'], template: true });
    }

    // other things a recruiter notices
    const notes = [];
    const n = words(text);
    const buzz = [...new Set((text.match(BUZZ) || []).map(x => x.toLowerCase()))];
    /@/.test(text) || notes.push('Add your email address at the top.');
    /\+?\d[\d\s-]{8,}\d/.test(text) || notes.push('Add a phone number at the top.');
    n > 700 && notes.push(`It is about ${n} words. Freshers should aim for one page, roughly 350 to 500 words.`);
    n < 120 && notes.push('It is quite short. Add your projects, internships and the tools you used.');
    buzz.length && notes.push(`Replace empty phrases (${buzz.slice(0, 4).join(', ')}) with proof: a project, a result, a number.`);
    bullets.length || notes.push('I could not find bullet points. Put each project or job as short bullet lines starting with an action word.');

    return {
        ok: true, role: role.title, words: n, fresher,
        match: { have: mustHave.length, total: role.must.length, pct: Math.round(100 * mustHave.length / (role.must.length || 1)) },
        keywords: { found: mustHave.map(label), missing: mustMissing.map(label), niceMissing: niceMissing.map(label) },
        sections: { found: found.map(s => NAMES[s]), missing: missingSections.map(s => NAMES[s]), order: { ok: !issues.length, issues: issues.slice(0, 3), suggested } },
        bullets: { count: bullets.length, weak: weak.map(b => ({ text: b.text, reasons: b.why })) },
        rewrites, notes
    };
}

// ---------- a 3-line profile summary from the Fyndr profile ----------
// -> { lines: [3], text, placeholders: n }. Only facts that are in the profile are used; anything else is a [placeholder].
export function profileSummary(p = {}, role = null) {
    p = p || {};
    const qual = oneLine(p.qualification, 40);
    const field = oneLine(p.field, 60);
    const target = role ? role.title : oneLine(p.headline, 60) || '[your target role]';
    const who = qual && field ? `${qual} in ${field}` : qual ? `${qual} qualification` : field ? `Studying ${field}` : '[your qualification and field]';
    const wanted = new Set(role ? [...role.must, ...role.nice].flatMap(itemKeys) : []);
    const skills = [...new Set((Array.isArray(p.skills) ? p.skills : []).map(s => oneLine(s, 30)).filter(Boolean))];
    const rel = s => (extractSkills(s).some(k => wanted.has(k)) ? 1 : 0);
    const top = skills.sort((a, b) => rel(b) - rel(a)).slice(0, 5);
    const years = !isFresher(p.experience) ? oneLine(p.experience, 20) : '';
    const job = Array.isArray(p.jobs) ? p.jobs.find(j => j && (j.role || j.org)) : null;
    const lines = [
        `${who}, aiming for a ${target} role.`,
        top.length ? `Skilled in ${list(top)}${years ? `, with ${years} of experience` : ''}.` : 'Skilled in [add 3 to 5 skills you really have].',
        job ? `Worked as ${oneLine(job.role, 60) || 'a team member'}${job.org ? ' at ' + oneLine(job.org, 60) : ''}.` : '[Add one project or internship you did and its result.]'
    ];
    return { lines, text: lines.join('\n'), placeholders: lines.join(' ').split('[').length - 1 };
}
