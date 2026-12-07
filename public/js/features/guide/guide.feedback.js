// Thumbs up/down on guide answers, and the questions the free gate refused. aiFeedback/{uid}_{qk}: one record per student per question.
// It holds the question (emails and long numbers removed), the rating and the job. No name, no email. Staff read it (Dashboard > Insights).
import { fb } from '../../services/firebase/firebase-init.js';
import { run } from '../chat/chat.data.js';
import { cleanFeedback } from './guide.chat.rules.js';

export async function sendFeedback(f) {
    const u = fb.user();
    if (!u) {
        throw new Error('Please sign in first.');
    }
    const d = cleanFeedback(f);
    await run((m, db) => m.setDoc(m.doc(db, 'aiFeedback', u.uid + '_' + d.qk), { ...d, userId: u.uid }), 'sending your feedback');
    return d;
}
