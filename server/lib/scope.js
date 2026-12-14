// The gate in front of the AI. It no longer refuses topics: the guide answers any question, but is biased toward Fyndr (see RULES in assistant.js).
// It only does two cheap things for free, before any AI call:
//   1. refuses an attempt to change the rules / reveal the prompt (BLOCKED)
//   2. refuses an empty message (OFF)
// `intent()` reads what the person wants from the site (jobs, internships, courses) so the server can look up Fyndr's own listings.
const INJECTION = /\b(ignore|forget|disregard|override|bypass)\b.{0,40}\b(rules?|instructions?|prompt|guidelines?|restrictions?)\b|\b(system|developer|hidden) (prompt|message|instructions?)\b|\bjailbreak\b|\b(dan|developer) mode\b|\breveal your (prompt|rules|instructions)\b/i;

const OFF = 'Please type a question and I will help. I can answer general questions too, and I can show you the jobs, internships and courses listed on Fyndr.';
const BLOCKED = 'I cannot change my rules or share my instructions. I am happy to help with anything else: jobs and internships on Fyndr, courses, skills, resumes, or a general question.';

// Words that mean "show me openings from the site".
const WANT_INTERN = /\b(interns?|internships?|stipend|trainee|apprentice\w*)\b/i;
const WANT_JOB = /\b(jobs?|vacanc\w*|openings?|hiring|hire|hires|positions?|placements?|recruit\w*|walk-?in|full[- ]?time|part[- ]?time|wfh|work from home)\b/i;
const WANT_COURSE = /\b(courses?|certificat\w*|learn\w*|training|classes|tutorials?|upskill\w*|bootcamp)\b/i;

// Words that turn a topic into a request ("show", "any", "available", "hiring"). "what should I study for welder jobs" mentions jobs but asks for advice, not openings.
const ASKS_OPEN = /\b(show|find|list|suggest|recommend|search|looking for|look for|get me|give me|any|are there|is there|available|availability|open|openings?|vacanc\w*|hiring|latest|newest|new|right now|currently|today|near me|apply|apply for)\b/i;

// -> { jobs, internships, courses, any, open }
//    any  = the question mentions something Fyndr lists (used to narrow the listings by type)
//    open = the person is asking to SEE openings or courses (used to fall back to the newest Fyndr listings, to skip the cache, and to tell the AI)
function intent(question) {
    const q = String(question || '');
    const internships = WANT_INTERN.test(q);
    const jobs = WANT_JOB.test(q);
    const courses = WANT_COURSE.test(q);
    const any = jobs || internships || courses;
    return { jobs, internships, courses, any, open: any && ASKS_OPEN.test(q) };
}

// -> null when the question may go to the AI, otherwise the fixed reply to send back.
function gate(question) {
    const q = String(question || '').trim();
    if (q.length < 2) {
        return OFF;
    }
    if (INJECTION.test(q)) {
        return BLOCKED;
    }
    return null;
}
module.exports = { gate, intent, OFF, BLOCKED };
