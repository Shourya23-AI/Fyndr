// Mock interview for the career guide. Pure functions: no DOM, no network, no AI (so it costs nothing and nothing leaves the device).
// Questions come from the fixed bank in interview.bank.js, picked for the dream job with the skills in roles.js.
// The feedback is a transparent check of keywords and structure, NOT a real interviewer's opinion: the screen says so.
import { INTRO, GENERAL, AREA, SKILL } from './interview.bank.js';
import { itemKeys } from './roles.js';

export const QUESTIONS = 5;
const shuffle = (a, rng) => {
    const x = [...a];
    for (let i = x.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
};
const tag = (q, kind, key = '') => ({ ...q, kind, id: kind + (key ? ':' + key : ':' + q.topic.toLowerCase().replace(/\W+/g, '-')) });

// INTRO first, then up to 2 questions on the job's own skills, one scenario for its area, and general ones to make 5.
export function pickQuestions(role, n = QUESTIONS, rng = Math.random) {
    const out = [tag(INTRO, 'intro')];
    const used = new Set(out.map(q => q.topic));
    const add = q => {
        if (q && out.length < n && !used.has(q.topic)) {
            used.add(q.topic);
            out.push(q);
        }
    };
    if (role) {
        // for "any one of these" skills, the first one that has a question
        const keys = [...role.must, ...role.nice].map(x => itemKeys(x).find(k => SKILL[k])).filter(Boolean);
        const must = shuffle([...new Set(keys.slice(0, Math.max(2, role.must.length)))], rng);
        for (const k of must.slice(0, 2)) {
            add(tag(SKILL[k], 'skill', k));
        }
        add(AREA[role.domain] ? tag(AREA[role.domain], 'area', role.domain) : null);
        for (const k of shuffle(keys, rng)) { // a third skill question when the job has no area scenario
            if (out.length >= n - 1) {
                break;
            }
            add(tag(SKILL[k], 'skill', k));
        }
    }
    for (const q of shuffle(GENERAL, rng)) {
        add(tag(q, 'general'));
    }
    return out;
}

// ---------- grading ----------
const EXAMPLE = /\b(for example|for instance|e\.g\.?|when i|in my (?:project|college|class|internship|last)|i (?:built|made|used|created|worked|designed|wrote|led|handled|did|solved)|during my|last year|once)\b/i;
const RESULT = /\d|%|result|improv|increas|reduc|saved|faster|won|selected|completed|finished|delivered|solved|learned|learnt/i;
const hit = (text, wordsIn, k) => (/[^a-z0-9]/.test(k) ? text.includes(k) : wordsIn.some(w => w === k || (k.length >= 4 && w.startsWith(k))));

// -> { score 1-5, good: [...], add: [...], words, covered: [labels], missed: [labels] }
export function gradeAnswer(q, answer) {
    const text = String(answer ?? '').toLowerCase();
    const ws = text.match(/[a-z0-9+#.'/-]+/g) || [];
    const n = (String(answer ?? '').match(/\S+/g) || []).length;
    const covered = q.points.filter(p => p.any.some(k => hit(text, ws, k)));
    const missed = q.points.filter(p => !covered.includes(p));
    const example = EXAMPLE.test(text);
    const result = RESULT.test(text);
    const ratio = covered.length / q.points.length;
    const out = { words: n, covered: covered.map(p => p.label), missed: missed.map(p => p.label), good: [], add: [] };
    if (n < 8) {
        return { ...out, score: 1, add: ['Write a fuller answer: two or three sentences at least.', ...missed.slice(0, 2).map(p => 'Mention ' + p.label + '.')] };
    }
    let score = 1 + Math.round(ratio * 3) + (example || result ? 1 : 0);
    n < 20 && (score = Math.min(score, 3));
    n > 250 && (score -= 1);
    score = Math.max(1, Math.min(5, score));
    covered.slice(0, 3).forEach(p => out.good.push('You mentioned ' + p.label + '.'));
    example && out.good.push('You backed it up with an example.');
    n >= 30 && n <= 200 && out.good.push('The length is about right.');
    out.good.length || out.good.push('You answered the question. Now make it more specific.');
    missed.slice(0, 3).forEach(p => out.add.push('Add ' + p.label + '.'));
    example || out.add.push('Add a real example from a project, class or job.');
    result || out.add.push('Add a result or a number.');
    n < 30 && out.add.push('Say a little more: aim for 30 to 150 words.');
    n > 250 && out.add.push('Shorten it: a good answer is under about 150 words.');
    return { ...out, score };
}

// results: [{ topic, score }] (score 0 = skipped). -> overall result for the summary screen.
export function summarise(results) {
    const done = results.filter(r => r.score > 0);
    const avg = done.length ? Math.round(10 * done.reduce((s, r) => s + r.score, 0) / done.length) / 10 : 0;
    const best = done.length ? done.reduce((a, b) => (b.score > a.score ? b : a)) : null;
    const worst = done.length ? done.reduce((a, b) => (b.score < a.score ? b : a)) : null;
    return {
        answered: done.length, skipped: results.length - done.length, average: avg,
        level: !done.length ? 'No answers yet' : avg >= 4.5 ? 'Excellent' : avg >= 3.5 ? 'Good' : avg >= 2.5 ? 'Fair' : 'Needs practice',
        best: best && best.topic, worst: worst && worst.score < 5 && done.length > 1 ? worst.topic : null,
        practise: done.filter(r => r.score <= 3).map(r => r.topic)
    };
}
