// The site's approved listings, for the AI on Vercel (api/assistant.js).
// The website reads its listings straight from Firestore, and approved listings are public (firestore.rules: `resource.data.status == 'approved'`),
// so the function can read them the same way over Firestore's REST API: no key, no service account, nothing new to set up.
// The Node server (server.js) does not use this: it answers from its own database (assistant.js).
//
// The list is kept in memory and read again at most every AI_LISTINGS_MINUTES (default 60), so one warm instance costs at most
// 24 reads of the collection a day (each read of up to AI_LISTINGS_MAX documents counts toward Firestore's free daily reads).
// If Firestore cannot be reached the AI still answers, just without listings (it is then told to send the person to the Jobs page).
const PROJECT_ID = () => process.env.FIREBASE_PROJECT_ID || 'fyndr-aiml4';
const BASE = () => (process.env.FIRESTORE_BASE || 'https://firestore.googleapis.com/v1').replace(/\/+$/, '');
const MAX = () => Number(process.env.AI_LISTINGS_MAX) || 1000;
const TTL_MS = () => (Number(process.env.AI_LISTINGS_MINUTES) || 60) * 60e3;
// Only what matching and the cards need. The description is used to match a question and is never sent to the AI.
const FIELDS = ['title', 'orgName', 'description', 'location', 'type', 'pay', 'stipend', 'duration', 'remote', 'status', 'source', 'created', 'lastSeen'];

// Same rule as public/js/features/listings/expiry.js (a test checks they agree): imported listings count from the last time the importer saw them.
const LIFE_DAYS = { import: 45, posted: 90 };
const isExpired = (l, nowMs = Date.now()) => l.status === 'approved' && nowMs - Date.parse((l.source === 'import' && l.lastSeen) || l.created || 0) > (l.source === 'import' ? LIFE_DAYS.import : LIFE_DAYS.posted) * 864e5;

// Firestore REST wraps every value in its type: {"stringValue": "x"}.
function fromValue(v) {
    if (!v || typeof v !== 'object') {
        return null;
    }
    if ('stringValue' in v) {
        return v.stringValue;
    }
    if ('integerValue' in v) {
        return Number(v.integerValue);
    }
    if ('doubleValue' in v) {
        return v.doubleValue;
    }
    if ('booleanValue' in v) {
        return v.booleanValue;
    }
    if ('timestampValue' in v) {
        return v.timestampValue;
    }
    if ('arrayValue' in v) {
        return (v.arrayValue.values || []).map(fromValue);
    }
    if ('mapValue' in v) {
        return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, fromValue(x)]));
    }
    return null;
}
const fromDoc = d => ({ id: String(d.name || '').split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, fromValue(v)])) });

async function fetchApproved(fetchFn) {
    const max = MAX();
    const r = await fetchFn(`${BASE()}/projects/${PROJECT_ID()}/databases/(default)/documents:runQuery`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ structuredQuery: {
            from: [{ collectionId: 'listings' }],
            where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'approved' } } }, // the rules only allow a query that asks for approved ones
            select: { fields: FIELDS.map(fieldPath => ({ fieldPath })) },
            limit: max
        } })
    });
    if (!r.ok) {
        throw new Error('Firestore answered ' + r.status);
    }
    const out = await r.json();
    const list = Array.isArray(out) ? out : [];
    const err = list.find(x => x && x.error);
    if (err) {
        throw new Error('Firestore: ' + String(err.error.message || err.error.status || 'error').slice(0, 120));
    }
    const rows = list.filter(x => x && x.document).map(x => fromDoc(x.document));
    if (rows.length >= max) {
        console.warn('[live-listings] ' + max + ' listings read: there may be more. Raise AI_LISTINGS_MAX to let the guide see them all.');
    }
    return rows;
}

// A small cache around fetchApproved. A failed read is not retried for a minute (so a Firestore outage does not slow every question),
// and the last good list is used for up to 6 hours meanwhile.
function createSource({ fetchFn = (...a) => fetch(...a), now = Date.now, retryMs = 60e3, staleMs = 6 * 3600e3 } = {}) {
    let data = null; // { t, rows }
    let failedAt = 0;
    let inflight = null;
    const stale = () => (data && now() - data.t < staleMs ? data.rows : []);
    async function get() {
        if (data && now() - data.t < TTL_MS()) {
            return data.rows;
        }
        if (failedAt && now() - failedAt < retryMs) {
            return stale();
        }
        inflight = inflight || fetchApproved(fetchFn)
            .then(rows => {
                data = { t: now(), rows };
                failedAt = 0;
                return rows;
            })
            .catch(e => {
                failedAt = now();
                console.warn('[live-listings] could not read the listings: ' + String(e && e.message || e).slice(0, 160));
                return stale();
            })
            .finally(() => { inflight = null; });
        return inflight;
    }
    return { get, clear: () => { data = null; failedAt = 0; } };
}
module.exports = { createSource, source: createSource(), fromValue, fromDoc, isExpired, fetchApproved, FIELDS };
