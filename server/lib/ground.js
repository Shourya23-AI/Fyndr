// A soft check on the AI's reply. It never blocks or replaces an answer: when the reply drifts outside Fyndr's own listings it ADDS one short,
// friendly note. The AI stays flexible (advice, examples, general knowledge) while openings stay Fyndr-only.
//   - a reply that sends people to other job sites for openings
//   - a reply that talks about concrete openings ("is hiring", "has an opening") when Fyndr has no matching listing
const OTHER_SITES = /\b(naukri|linkedin|indeed|glassdoor|internshala|foundit|monster(india)?|shine\.com|apna|workindia|timesjobs|wellfound|angel\.?list)\b/i;
const CLAIMS_OPENING = /\b(is|are|currently|now|actively)\s+hiring\b|\bhas (an? )?(open|current)?\s*(opening|vacancy|position)s?\b|\bopenings? (at|in|with)\b|\bapply (now|today|here) (at|on|to)\b/i;

const NOTE_SITES = 'Note: I only point to openings listed on Fyndr. Check the Jobs & Internships page for what is open now.';
const NOTE_NONE = 'Note: Fyndr has no matching listing right now, so please treat the above as general advice. Check the Jobs & Internships page again soon.';

// -> { reply, note }  (note = '' when the reply is fine)
function ground(reply, { live = [], open = false } = {}) {
    const text = String(reply || '');
    let note = '';
    if (OTHER_SITES.test(text) && !live.some(l => OTHER_SITES.test(l.title + ' ' + l.org))) {
        note = NOTE_SITES;
    } else if (open && !live.length && CLAIMS_OPENING.test(text)) {
        note = NOTE_NONE;
    }
    return { reply: note ? text + '\n\n' + note : text, note };
}
module.exports = { ground, NOTE_SITES, NOTE_NONE };
