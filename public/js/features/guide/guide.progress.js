// Roadmap progress: users/{uid}/progress/{job}. Only that student can read or change it (firestore.rules).
import { fb } from '../../services/firebase/firebase-init.js';
import { run } from '../chat/chat.data.js';

export const PROJECT_STEP = 'Build your project';
export const progressId = role => String(role || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'job';
export const stepsOf = r => [...r.phases.flatMap(p => p.items.map(i => i.label)), PROJECT_STEP];
const names = a => [...new Set((Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 80)))].slice(0, 40);
export const cleanProgress = (p, now = Date.now()) => ({
    role: String((p && p.role) || '').slice(0, 80), steps: names(p && p.steps), done: names(p && p.done),
    started: Number.isFinite(p && p.started) ? p.started : now, updated: now
});
// "Week X of Y" counts calendar weeks since the student first ticked a step; the bar counts ticked steps.
export function status(p, steps, total, now = Date.now()) {
    const done = steps.filter(s => p && p.done.includes(s)).length;
    const week = p && p.started ? Math.floor((now - p.started) / 6048e5) + 1 : 1;
    return { week: Math.max(1, Math.min(week, total)), total, done, of: steps.length, next: steps.find(s => !(p && p.done.includes(s))) || '' };
}
// What the AI is told: skills already finished and the next step. The project step is not a skill.
export const forAI = p => (p && p.done.length ? {
    done: p.done.filter(s => s !== PROJECT_STEP).slice(-15), next: p.steps.find(s => !p.done.includes(s)) || ''
} : null);

const ref = (m, db, role) => m.doc(db, 'users', fb.user().uid, 'progress', progressId(role));
export async function loadProgress(role) {
    if (!fb.user()) {
        return null;
    }
    return run(async (m, db) => {
        const s = await m.getDoc(ref(m, db, role));
        return s.exists() ? s.data() : null;
    }, 'loading your progress');
}
export async function saveProgress(p) {
    if (!fb.user()) {
        throw new Error('Please sign in first.');
    }
    const data = cleanProgress(p);
    await run((m, db) => m.setDoc(ref(m, db, data.role), data), 'saving your progress');
    return data;
}
