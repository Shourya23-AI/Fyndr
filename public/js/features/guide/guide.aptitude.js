// Aptitude practice for the career guide: numbers, logic and verbal questions from a fixed bank. No AI, no cost. Pure functions.
import { BANK, KINDS } from './aptitude.bank.js';

export const ROUND = 5;
const shuffle = (a, rng) => {
    const x = [...a];
    for (let i = x.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
};
// The options are shuffled, so the right answer is not always in the same place. answer is recomputed.
const prepare = (q, kind, rng) => {
    const order = shuffle(q.options.map((text, i) => ({ text, right: i === q.answer })), rng);
    return { id: q.id, kind, q: q.q, options: order.map(o => o.text), answer: order.findIndex(o => o.right), why: q.why };
};
// kind: 'numbers' | 'logic' | 'verbal' | 'mixed'
export function pickAptitude(kind, n = ROUND, rng = Math.random) {
    if (BANK[kind]) {
        return shuffle(BANK[kind], rng).slice(0, n).map(q => prepare(q, kind, rng));
    }
    const pools = KINDS.map(([k]) => shuffle(BANK[k], rng).map(q => [q, k]));
    const out = [];
    for (let i = 0; out.length < n && i < 8; i++) {
        pools.forEach(p => p[i] && out.length < n && out.push(p[i]));
    }
    return shuffle(out, rng).map(([q, k]) => prepare(q, k, rng));
}
export const checkChoice = (q, i) => ({ correct: i === q.answer, right: q.options[q.answer], why: q.why });

// results: [{ kind, correct }]
export function aptitudeSummary(results) {
    const by = {};
    KINDS.forEach(([k, name]) => { by[k] = { name, right: 0, total: 0 }; });
    results.forEach(r => { by[r.kind].total++; by[r.kind].right += r.correct ? 1 : 0; });
    const score = results.filter(r => r.correct).length;
    const weak = Object.values(by).filter(x => x.total && x.right / x.total < .6).map(x => x.name);
    return { score, total: results.length, by: Object.values(by).filter(x => x.total), weak };
}
