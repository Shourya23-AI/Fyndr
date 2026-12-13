// Which live listings go with a question. Shared by the Node server (assistant.js, listings from its own database) and the Vercel
// function (api/assistant.js, listings read from Firestore: live-listings.js). Pure: no database, no network.
const STOP = new Set('a an and are as at be but by can do for from get how i in is it me my of on or the to what which who with you your want need looking find show give tell about any some please job jobs internship internships course courses'.split(' '));
const words = q => String(q || '').toLowerCase().split(/[^a-z0-9+#.]+/).filter(w => w.length > 1 && !STOP.has(w));
const oneLine = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

const score = (ws, hay) => ws.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
const top = (list, hayOf, ws, n) => list.map(x => [score(ws, hayOf(x)), x]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, x]) => x);

// The words a question is searched with: the question, the job being checked, the last two things the person asked, and their skills.
const searchWords = (question, history, role, skills) => words([question, role, ...(history || []).filter(m => m.role === 'user').slice(-2).map(m => m.content), ...(skills || [])].join(' '));

// -> up to n approved, not expired listings, best match first, as the small cards the AI is given (and the browser shows).
// Only public fields leave the server, each cut short. A description is used for matching but never sent.
function pickLive(listings, isExpired, ws, n = 5) {
    return top((listings || []).filter(x => x.status === 'approved' && !isExpired(x)), x => (x.title + ' ' + x.orgName + ' ' + (x.description || '') + ' ' + x.location + ' ' + x.type).toLowerCase(), ws, n)
        .map(x => ({ id: x.id, title: oneLine(x.title, 90), org: oneLine(x.orgName, 60), type: x.type, place: oneLine(x.location, 40), pay: oneLine(x.pay || x.stipend || '', 40) }));
}
module.exports = { STOP, words, oneLine, score, top, searchWords, pickLive };
