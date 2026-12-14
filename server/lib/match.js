// Which live listings go with a question. Shared by the Node server (assistant.js, listings from its own database) and the Vercel
// function (api/assistant.js, listings read from Firestore: live-listings.js). Pure: no database, no network.
const STOP = new Set('a an and are as at be but by can do for from get how i in is it me my of on or the to what which who with you your want need looking find show give tell about any some please job jobs internship internships course courses'.split(' '));
const words = q => String(q || '').toLowerCase().split(/[^a-z0-9+#.]+/).filter(w => w.length > 1 && !STOP.has(w));
const oneLine = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

const score = (ws, hay) => ws.reduce((n, w) => n + ((w.length <= 3 ? new RegExp('(^|[^a-z0-9])' + w.replace(/[^a-z0-9]/g, '') + '([^a-z0-9]|$)').test(hay) : hay.includes(w)) ? 1 : 0), 0);
const top = (list, hayOf, ws, n) => list.map(x => [score(ws, hayOf(x)), x]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, x]) => x);

// Everyday short forms and spellings people type, mapped to what the listings say. Matching is by substring, so "intern" already finds "internship".
const ALIAS = {
    dev: 'developer', devs: 'developer', sde: 'software developer', swe: 'software engineer', fe: 'frontend', be: 'backend', fullstack: 'full stack', ds: 'data scientist', da: 'data analyst',
    ml: 'machine learning', ai: 'artificial intelligence', ui: 'design', ux: 'design', qa: 'tester', hr: 'human resources', pm: 'product manager', wfh: 'remote', ca: 'accountant',
    blr: 'bengaluru', bangalore: 'bengaluru', bengalooru: 'bengaluru', hyd: 'hyderabad', bom: 'mumbai', bombay: 'mumbai', madras: 'chennai', gurgaon: 'gurugram', ncr: 'delhi', noida: 'delhi', kolkata: 'kolkata', calcutta: 'kolkata', mysuru: 'mysore', cochin: 'kochi', trivandrum: 'thiruvananthapuram', pune: 'pune'
};
// "interning" -> "intern", "developers" -> "developer"
const stem = w => (w.length > 5 && /(ing|ers|ed)$/.test(w) ? w.replace(/(ing|ers|ed)$/, '') : w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const widen = ws => [...new Set(ws.flatMap(w => [w, stem(w), ...words(ALIAS[w] || '')]))];

// The words a question is searched with: the question, the job being checked, the last two things the person asked, and their skills.
const searchWords = (question, history, role, skills) => widen(words([question, role, ...(history || []).filter(m => m.role === 'user').slice(-2).map(m => m.content), ...(skills || [])].join(' ')));

// -> up to n approved, not expired listings, best match first, as the small cards the AI is given (and the browser shows).
// Only public fields leave the server, each cut short. A description is used for matching but never sent.
// `want` = { jobs, internships, courses, any } from scope.intent(): when the person asks for openings, the list is narrowed to that type,
// and when the person asked to see openings and no word matched ("show me jobs", "anything for freshers?") the newest Fyndr listings are returned instead of nothing.
// Only listings that are on Fyndr (approved, not expired) can ever be returned: nothing from outside the site.
const TYPE_OF = t => String(t || '').toLowerCase();
function pickLive(listings, isExpired, ws, n = 6, want = null) {
    let pool = (listings || []).filter(x => x && x.status === 'approved' && !isExpired(x));
    if (want && want.any) {
        // Fyndr's Jobs page lists jobs and internships together, so a "jobs" question covers both; a pure internship or course question stays strict
        const types = [...(want.jobs ? ['job', 'internship'] : []), ...(want.internships ? ['internship'] : []), ...(want.courses ? ['course'] : [])];
        const narrowed = pool.filter(x => types.some(t => TYPE_OF(x.type).includes(t)));
        if (narrowed.length) {
            pool = narrowed;
        }
    }
    const hay = x => (x.title + ' ' + x.orgName + ' ' + (x.description || '') + ' ' + x.location + ' ' + x.type).toLowerCase();
    let out = top(pool, hay, ws, n);
    if (!out.length && want && want.open) {
        const t = x => Date.parse((x.source === 'import' && x.lastSeen) || x.created || 0) || 0;
        out = [...pool].sort((a, b) => t(b) - t(a)).slice(0, n); // nothing matched the words: show the newest on Fyndr
    }
    return out.map(x => ({
        id: x.id, title: oneLine(x.title, 90), org: oneLine(x.orgName, 60), type: x.type, place: oneLine(x.location, 40), pay: oneLine(x.pay || x.stipend || '', 40),
        duration: oneLine(x.duration, 30), remote: x.remote === true ? 'yes' : '', about: about(x.description)
    }));
}
// A short plain-text summary of what the listing says, so the AI can answer questions about it (skills asked, duties, who can apply).
// Links and email addresses are removed: the card carries the real Open / Apply buttons, and a listing's text must never smuggle in a link.
const about = d => oneLine(String(d || '').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, ''), 320);

// How many open listings Fyndr has right now, by type: lets the AI answer "how many internships are there?" from the site's own data.
function counts(listings, isExpired) {
    const out = { total: 0 };
    for (const x of listings || []) {
        if (x && x.status === 'approved' && !isExpired(x)) {
            out.total++;
            out[x.type] = (out[x.type] || 0) + 1;
        }
    }
    return out;
}
module.exports = { STOP, words, oneLine, score, top, searchWords, pickLive, counts, about };
