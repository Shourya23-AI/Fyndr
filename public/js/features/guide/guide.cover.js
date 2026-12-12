// Cover letter writer for the career guide. Pure functions: no DOM, no network, no AI. The name stays in the browser.
// The letter is built from the student's own profile. It never invents experience: a missing fact becomes a [placeholder] to fill in,
// and a skill from a pasted listing is only claimed when the profile already has it. Under 200 words.
import { extractSkills, skillLabel } from '../suggestions/engine.js';
import { itemKeys } from './roles.js';
import { isFresher } from './guide.resume.js';

export const LISTING_MAX = 4000;
export const LETTER_WORDS = 200;
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').replace(/[[\]<>]/g, '').trim().slice(0, n);
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const countWords = s => (String(s).match(/\S+/g) || []).length;

// -> { text, words, placeholders: [...], matched: [skills claimed], gaps: [skills the listing wants that the profile lacks] }
export function coverLetter({ profile = {}, role = null, roleTitle = '', company = '', manager = '', listing = '', name = '' } = {}) {
    const p = profile || {};
    const title = clean(roleTitle, 60) || (role && role.title) || '[Role title]';
    const org = clean(company, 60) || '[Company name]';
    const to = clean(manager, 40) || 'Hiring Manager';
    const me = clean(name, 60) || '[Your name]';
    const qual = clean(p.qualification, 40);
    const field = clean(p.field, 60);
    const own = [...new Set((Array.isArray(p.skills) ? p.skills : []).map(s => clean(s, 30)).filter(Boolean))];
    const ownKeys = new Set(extractSkills(own.join(', ')));

    // which skills to talk about: the ones the listing (or the job) asks for AND the profile already has
    const asked = listing ? extractSkills(String(listing).slice(0, LISTING_MAX)) : role ? [...role.must, ...role.nice].flatMap(itemKeys) : [];
    const matched = [...new Set(asked.filter(k => ownKeys.has(k)))].slice(0, 3).map(skillLabel);
    const gaps = listing ? [...new Set(asked.filter(k => !ownKeys.has(k)))].slice(0, 6).map(skillLabel) : [];

    const background = field || qual ? `My background is in ${field || 'my field of study'}${qual ? ` (${qual})` : ''}.` : 'My background is in [your field of study].';
    const skillLine = matched.length
        ? `My skills include ${list(matched)}, which match what this role asks for.`
        : own.length ? `My skills include ${list(own.slice(0, 3))}.` : 'My skills include [2 or 3 skills you really have that the job asks for].';
    const job = Array.isArray(p.jobs) ? p.jobs.find(j => j && (j.role || j.org)) : null;
    const proof = job
        ? `I have worked as ${clean(job.role, 60) || 'a team member'}${job.org ? ' at ' + clean(job.org, 60) : ''}.`
        : isFresher(p.experience) ? 'I am a fresher and I have [one project, internship or course you did, and what you achieved].' : `I have ${clean(p.experience, 20)} of work experience, including [one achievement with a result].`;
    const why = `I would like to join ${org} because [one real reason, such as its work, product or values].`;

    const build = parts => parts.filter(Boolean).join('\n\n');
    const letter = proofOn => build([
        `Dear ${to},`,
        `I am writing to apply for the ${title} position at ${org}. ${background}`,
        `${skillLine}${proofOn ? ' ' + proof : ''}`,
        why,
        'Thank you for your time. I would welcome the chance to discuss how I can contribute to your team.',
        `Sincerely,\n${me}\n[Your phone] | [Your email]`
    ]);
    let text = letter(true);
    if (countWords(text) >= LETTER_WORDS) {
        text = letter(false); // drop the optional sentence rather than ever pass the limit
    }
    return { text, words: countWords(text), placeholders: [...new Set(text.match(/\[[^\]]+\]/g) || [])], matched, gaps };
}
