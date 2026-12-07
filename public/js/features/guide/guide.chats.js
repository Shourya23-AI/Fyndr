// Saved "Ask the guide" chats: users/{uid}/chats/{chatId}. firestore.rules lets only the student read, change or delete their own.
// Same pattern as the liked books (features/liked/liked.data.js): the browser talks to Firestore directly.
import { fb } from '../../services/firebase/firebase-init.js';
import { run, rows } from '../chat/chat.data.js';
import { cleanChat, MAX_CHATS } from './guide.chat.rules.js';

const me = () => {
    const u = fb.user();
    if (!u) {
        throw new Error('Please sign in first.');
    }
    return u.uid;
};
export const newChatId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Newest first. Chats beyond MAX_CHATS (the oldest) are deleted here, so a student never piles up more than that.
export async function listChats() {
    const uid = me();
    return run(async (m, db) => {
        const all = rows(await m.getDocs(m.query(m.collection(db, 'users', uid, 'chats'), m.orderBy('updated', 'desc'), m.limit(MAX_CHATS + 20))));
        await Promise.all(all.slice(MAX_CHATS).map(c => m.deleteDoc(m.doc(db, 'users', uid, 'chats', c.id)).catch(() => { })));
        return all.slice(0, MAX_CHATS);
    }, 'loading your chats');
}
export async function saveChat(id, chat) {
    const uid = me();
    const data = cleanChat(chat);
    await run((m, db) => m.setDoc(m.doc(db, 'users', uid, 'chats', id), data), 'saving your chat');
    return data;
}
export async function deleteChat(id) {
    const uid = me();
    await run((m, db) => m.deleteDoc(m.doc(db, 'users', uid, 'chats', id)), 'deleting the chat');
}
