// The career guide's practice tools, shown inside the chat: resume check, cover letter, mock interview and aptitude practice.
// All of it runs in the browser from fixed rules and question banks: no AI calls, and nothing typed here (a resume has a name, email and phone)
// is sent anywhere. The chat (guide.view.js) hands over a small "kit" so this file never touches its internals.
import { esc } from '../../core/dom.js';
import { ROLES, roleById } from './roles.js';
import { reviewResume, profileSummary, RESUME_MAX } from './guide.resume.js';
import { coverLetter, LISTING_MAX, LETTER_WORDS } from './guide.cover.js';
import { pickQuestions, gradeAnswer, summarise, QUESTIONS } from './guide.interview.js';
import { pickAptitude, checkChoice, aptitudeSummary } from './guide.aptitude.js';
import { KINDS } from './aptitude.bank.js';

const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const tag = (cls, t) => `<span class="gd-tag ${cls}">${esc(t)}</span>`;
const ul = a => (a.length ? `<ul class="gd-ul">${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '');
const roleOptions = sel => ROLES.map(r => `<option value="${esc(r.id)}"${sel && sel.id === r.id ? ' selected' : ''}>${esc(r.title)}</option>`).join('');
const copyBox = (text, label) => `<textarea class="gd-ta" readonly rows="${Math.min(14, Math.max(3, String(text).split('\n').length + 1))}" aria-label="${esc(label)}">${esc(text)}</textarea><button type="button" class="button button-small" data-act="guide-copy">Copy</button>`;
export const PRIVATE = 'Checked in your browser only. Nothing you type here is sent to Fyndr or to any AI.';

// ---------- the tools menu (chips) ----------
export const toolChips = hasRole => [
    ['Check a job post for scams', 'x', 'scam'],
    ...(hasRole ? [['Check my resume', 'x', 't-resume'], ['Write a cover letter', 'x', 't-cover'], ['Mock interview', 'x', 't-mock']] : []),
    ['Aptitude practice', 'x', 't-apt']
];

// ---------- resume ----------
export const resumeForm = role => `<form class="gd-card gd-tool" data-form="guide-resume" autocomplete="off"><h3>Resume check</h3>
<p class="desc">Paste your resume text (copy it from your Word or PDF file), or choose a .txt file. ${PRIVATE}</p>
<label class="gd-lab">Job you are applying for<select name="role" required>${roleOptions(role)}</select></label>
<label class="gd-lab">Your resume<textarea class="gd-ta" name="text" rows="10" maxlength="${RESUME_MAX}" placeholder="Paste your resume here" required></textarea></label>
<label class="gd-lab gd-file">Or choose a .txt file<input type="file" accept=".txt,text/plain" data-gd-file="text"></label>
<button class="button">Check my resume</button><p class="err"></p></form>`;

export function reviewHtml(r, summary) {
    const km = r.keywords;
    const secs = r.sections;
    return `<div class="gd-card gd-tool"><h3>Resume check: ${esc(r.role)}</h3>
<p class="gd-line ${r.match.pct >= 70 ? 'ok' : r.match.pct >= 40 ? 'info' : 'warn'}"><b>${r.match.have} of ${r.match.total}</b> core skills for this job appear in your resume.</p>
<div class="gd-sec"><h4>Keywords</h4>${km.found.length ? `<div class="gd-tags">${km.found.map(k => tag('have', k)).join('')}</div>` : ''}${km.missing.length ? `<p class="desc">Not found in your resume:</p><div class="gd-tags">${km.missing.map(k => tag('need', k)).join('')}</div>` : '<p class="gd-line ok">Every core skill is mentioned.</p>'}${km.niceMissing.length ? `<div class="gd-tags" style="margin-top:6px">${km.niceMissing.map(k => tag('nice', k)).join('')}</div>` : ''}
<p class="desc">Add a keyword only if it is true for you. If it is not, learn it and build something with it first.</p></div>
<div class="gd-sec"><h4>Order of sections</h4>${secs.order.ok ? '<p class="gd-line ok">Your sections are in a good order.</p>' : ul(secs.order.issues.map(esc))}${secs.order.ok ? '' : `<p class="desc">A good order: ${esc(secs.order.suggested.join(' \u2192 '))}.</p>`}${secs.missing.length ? `<p class="gd-line warn">Add a section for: ${esc(list(secs.missing))}.</p>` : ''}</div>
${r.bullets.weak.length ? `<div class="gd-sec"><h4>Bullets that need work</h4>${ul(r.bullets.weak.map(b => `\u201C${esc(b.text)}\u201D<br><span class="desc">${esc(b.reasons.join('; '))}</span>`))}</div>` : ''}
<div class="gd-sec"><h4>3 rewrites to try</h4><p class="desc">Fill each [bracket] with a real detail. If a line is not true for you, do not use it.</p>
${r.rewrites.map(w => `<div class="gd-diff">${w.before ? `<p class="gd-was">${esc(w.before)}</p>` : ''}<p class="gd-now">${esc(w.after)}</p></div>`).join('')}</div>
${r.notes.length ? `<div class="gd-sec"><h4>Also</h4>${ul(r.notes.map(esc))}</div>` : ''}
<div class="gd-sec"><h4>Your 3-line profile summary</h4><p class="desc">Built from your Fyndr profile. Fill the [brackets], then paste it at the top of your resume.</p>${copyBox(summary.text, 'Profile summary')}</div>
<p class="desc">${esc(PRIVATE)} This is a rules-based check, not a recruiter\u2019s opinion.</p></div>`;
}

// ---------- cover letter ----------
export const coverForm = role => `<form class="gd-card gd-tool" data-form="guide-cover" autocomplete="off"><h3>Cover letter</h3>
<p class="desc">I write it from your Fyndr profile. I never invent experience: anything I do not know becomes a [bracket] for you to fill. ${PRIVATE}</p>
<label class="gd-lab">Job<select name="role" required>${roleOptions(role)}</select></label>
<label class="gd-lab">Company (optional)<input name="company" maxlength="60" placeholder="e.g. the company name from the listing"></label>
<label class="gd-lab">Hiring manager (optional)<input name="manager" maxlength="40" placeholder="Leave empty for \u201CHiring Manager\u201D"></label>
<label class="gd-lab">Paste the job listing (optional)<textarea class="gd-ta" name="listing" rows="5" maxlength="${LISTING_MAX}" placeholder="I will mention only the listed skills you already have in your profile"></textarea></label>
<button class="button">Write my cover letter</button><p class="err"></p></form>`;

export const coverHtml = c => `<div class="gd-card gd-tool"><h3>Your cover letter draft</h3>
<p class="desc">${c.words} words. You can edit it here before you copy it.</p>
<textarea class="gd-ta" rows="${Math.min(18, c.text.split('\n').length + 2)}" aria-label="Cover letter" maxlength="1600">${esc(c.text)}</textarea><button type="button" class="button button-small" data-act="guide-copy">Copy</button>
${c.placeholders.length ? `<div class="gd-sec"><h4>Fill these before you send it</h4><div class="gd-tags">${c.placeholders.map(p => tag('part', p)).join('')}</div></div>` : ''}
${c.matched.length ? `<p class="gd-line ok">I mentioned only skills from your profile: ${esc(list(c.matched))}.</p>` : ''}
${c.gaps.length ? `<p class="gd-line warn">The listing also asks for ${esc(list(c.gaps))}. Mention these only if you really have them.</p>` : ''}
<p class="desc">${esc(PRIVATE)} Keep it under ${LETTER_WORDS} words and send it with your resume.</p></div>`;

// ---------- mock interview ----------
const dots = n => `<span class="gd-dotscore" aria-label="${n} out of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
export const questionHtml = (i, n, q) => `<b>Question ${i + 1} of ${n}</b> <span class="gd-tag nice">${esc(q.topic)}</span><br>${esc(q.q)}`;
export const feedbackHtml = (g, q) => `<div class="gd-card gd-tool"><div class="gd-fb"><b>${g.score} / 5</b> ${dots(g.score)}</div>
${g.good.length ? `<div class="gd-sec"><h4>What was good</h4>${ul(g.good.map(esc))}</div>` : ''}
${g.add.length ? `<div class="gd-sec"><h4>What to add</h4>${ul(g.add.map(esc))}</div>` : ''}
<p class="desc"><b>Tip:</b> ${esc(q.tip)}</p><p class="desc">A keyword and structure check for practice, not a real interviewer\u2019s opinion. It works best with answers in English.</p></div>`;
export const mockSummaryHtml = (s, rows, role) => `<div class="gd-card gd-tool"><h3>Mock interview summary</h3>
<div class="gd-fb"><b>${s.answered ? s.average.toFixed(1) + ' / 5' : '\u2013'}</b> <span class="gd-tag ${s.average >= 3.5 ? 'have' : s.average >= 2.5 ? 'part' : 'need'}">${esc(s.level)}</span></div>
<div class="gd-sec"><h4>Your scores</h4>${ul(rows.map(r => `${esc(r.topic)}: ${r.score ? r.score + ' / 5' : 'skipped'}`))}</div>
${s.best ? `<p class="gd-line ok">Strongest: ${esc(s.best)}.</p>` : ''}${s.worst ? `<p class="gd-line warn">Practise most: ${esc(s.worst)}.</p>` : ''}
${s.practise.length ? `<p class="desc">Practise these again: ${esc(list(s.practise))}. Use the STAR shape (Situation, Task, Action, Result) and add a real example and a number.</p>` : ''}
${role ? `<p class="desc">Practice for ${esc(role.title)}. Try again for a different mix of questions.</p>` : ''}</div>`;

// ---------- aptitude ----------
export const aptQuestionHtml = (i, n, q) => `<b>Question ${i + 1} of ${n}</b> <span class="gd-tag nice">${esc(KINDS.find(k => k[0] === q.kind)[1])}</span><br>${esc(q.q)}`;
export const aptAnswerHtml = (c, q) => `<div class="gd-card gd-tool"><p class="gd-line ${c.correct ? 'ok' : 'warn'}"><b>${c.correct ? 'Correct.' : 'Not quite.'}</b> ${c.correct ? '' : `The answer is <b>${esc(c.right)}</b>.`}</p><p class="desc">${esc(c.why)}</p></div>`;
export const aptSummaryHtml = s => `<div class="gd-card gd-tool"><h3>Aptitude practice result</h3><div class="gd-fb"><b>${s.score} / ${s.total}</b></div>
<div class="gd-sec">${ul(s.by.map(x => `${esc(x.name)}: ${x.right} of ${x.total}`))}</div>
${s.weak.length ? `<p class="gd-line warn">Practise more: ${esc(list(s.weak))}.</p>` : '<p class="gd-line ok">Nice work. Try a mixed round again, or a different topic.</p>'}
<p class="desc">Written exams for jobs often use questions like these. Short daily practice works better than one long session.</p></div>`;

// ---------- the flows (they use the kit the chat hands over) ----------
// shows the chips and remembers them, so they can come back if the student types instead of tapping
const show = (kit, step, ph, chips) => {
    kit.g.tool && (kit.g.tool.last = [step, ph, chips]);
    kit.ask(step, ph, chips);
};
const profileOf = g => ({ ...(g.p || {}) });
const rolePicked = (g, id) => roleById(id) || g.role;

// the chat chips for these tools: kind starts with "t-"
export async function pick(kit, id, value, kind) {
    const { g, put, say } = kit;
    const ask = (...a) => show(kit, ...a);
    if (kind === 't-resume') {
        put('bot', resumeForm(g.role));
        wireFiles();
        return ask('more', 'Add skills you have, e.g. SQL, Excel', again(g));
    }
    if (kind === 't-cover') {
        put('bot', coverForm(g.role));
        return ask('more', 'Add skills you have, e.g. SQL, Excel', again(g));
    }
    if (kind === 't-mock') {
        const qs = pickQuestions(g.role);
        g.tool = { type: 'mock', qs, i: 0, results: [] };
        await say(id, `Let\u2019s practise ${QUESTIONS} questions${g.role ? ' for <b>' + esc(g.role.title) + '</b>' : ''}, one at a time. Answer like you would in a real interview: a few sentences, with an example. I will give short feedback and a score out of 5 after each one.`);
        return nextMock(kit, id);
    }
    if (kind === 't-apt') {
        await say(id, 'Aptitude practice: five short questions with the answer and an explanation after each. Pick a topic:');
        return ask('t-apt', 'Pick a topic below', [...KINDS.map(([k, n]) => [n, k, 't-aptk']), ['Mixed round', 'mixed', 't-aptk']]);
    }
    if (kind === 't-aptk') {
        g.tool = { type: 'apt', qs: pickAptitude(value), i: 0, results: [] };
        return nextApt(kit, id);
    }
    if (kind === 't-opt') {
        const t = g.tool;
        if (!t || t.type !== 'apt') {
            return;
        }
        const q = t.qs[t.i];
        const c = checkChoice(q, Number(value));
        t.results.push({ kind: q.kind, correct: c.correct });
        put('bot', aptAnswerHtml(c, q));
        t.i++;
        return ask('t-next', 'Tap Next question', [[t.i < t.qs.length ? 'Next question' : 'See my result', 'x', 't-next']]);
    }
    if (kind === 't-next') {
        const t = g.tool;
        return t && t.type === 'apt' ? nextApt(kit, id) : t && t.type === 'mock' ? nextMock(kit, id) : undefined;
    }
    if (kind === 't-skip' || kind === 't-stop') {
        const t = g.tool;
        if (!t || t.type !== 'mock') {
            return;
        }
        if (kind === 't-skip') {
            t.results.push({ topic: t.qs[t.i].topic, score: 0 });
            t.i++;
        } else {
            t.i = t.qs.length;
        }
        return nextMock(kit, id);
    }
    if (kind === 't-menu') {
        return afterTool(kit, id);
    }
}

// a typed answer in the mock interview
export async function step(kit, id, text, s) {
    const { g, put, say } = kit;
    const t = g.tool;
    if (!t) {
        return afterTool(kit, id);
    }
    if (s !== 't-mock') { // typed while buttons are showing: show the buttons again
        await say(id, 'Please tap one of the buttons below.');
        return kit.ask(...t.last);
    }
    const q = t.qs[t.i];
    const r = gradeAnswer(q, text);
    t.results.push({ topic: q.topic, score: r.score });
    put('bot', feedbackHtml(r, q));
    t.i++;
    return show(kit, 't-next', 'Tap Next question', [[t.i < t.qs.length ? 'Next question' : 'See my summary', 'x', 't-next'], ['Stop here', 'x', 't-stop']]);
}

async function nextMock(kit, id) {
    const { g, put } = kit;
    const ask = (...a) => show(kit, ...a);
    const t = g.tool;
    if (t.i >= t.qs.length) {
        put('bot', mockSummaryHtml(summarise(t.results), t.results, g.role));
        g.tool = null;
        return afterTool(kit, id, 'Want to practise more?');
    }
    put('bot', questionHtml(t.i, t.qs.length, t.qs[t.i]));
    ask('t-mock', 'Type your answer (a few sentences)', [['Skip this question', 'x', 't-skip'], ['Stop here', 'x', 't-stop']]);
}
async function nextApt(kit, id) {
    const { g, put } = kit;
    const ask = (...a) => show(kit, ...a);
    const t = g.tool;
    if (t.i >= t.qs.length) {
        put('bot', aptSummaryHtml(aptitudeSummary(t.results)));
        g.tool = null;
        return afterTool(kit, id, 'Want another round?');
    }
    const q = t.qs[t.i];
    put('bot', aptQuestionHtml(t.i, t.qs.length, q));
    ask('t-apt', 'Pick an answer below', q.options.map((o, i) => [o, String(i), 't-opt']));
}
const again = g => [...toolChips(!!g.role), ...(g.role ? [['Back to my plan', 'x', 'back']] : [])];
async function afterTool(kit, id, line = 'What would you like to do next?') {
    const { g, say, ask } = kit;
    await say(id, line);
    ask(g.role ? 'more' : 'job', g.role ? 'Add skills you have, e.g. SQL, Excel' : 'Type your dream job, e.g. Data analyst', again(g));
}

// forms inside the chat
export async function form(kit, name, d) {
    const { g, put } = kit;
    const role = rolePicked(g, d.role);
    if (name === 'resume') {
        const r = reviewResume(d.text, role, profileOf(g));
        if (!r.ok) {
            throw new Error(r.error);
        }
        put('bot', reviewHtml(r, profileSummary(profileOf(g), role)));
        return;
    }
    if (name === 'cover') {
        put('bot', coverHtml(coverLetter({ profile: profileOf(g), role, company: d.company, manager: d.manager, listing: d.listing, name: g.me && g.me.name })));
    }
}

// "choose a .txt file": the text goes into the box next to it (read in the browser)
function wireFiles(root = document) {
    root.querySelectorAll('input[data-gd-file]').forEach(inp => {
        if (inp.dataset.wired) {
            return;
        }
        inp.dataset.wired = '1';
        inp.addEventListener('change', () => {
            const f = inp.files && inp.files[0];
            const form = inp.closest('form');
            const err = form && form.querySelector('.err');
            const box = form && form.querySelector('textarea[name="' + inp.dataset.gdFile + '"]');
            if (!f || !box) {
                return;
            }
            err && (err.textContent = '');
            if (!/\.txt$/i.test(f.name) && f.type !== 'text/plain') {
                err && (err.textContent = /\.pdf$/i.test(f.name) ? 'PDF files are not read here. Open the PDF, select all, copy, and paste the text into the box.' : 'Please choose a .txt file, or paste the text.');
                inp.value = '';
                return;
            }
            if (f.size > 200000) {
                err && (err.textContent = 'That file is too big. A resume is a few pages of text.');
                inp.value = '';
                return;
            }
            const rd = new FileReader();
            rd.onload = () => { box.value = String(rd.result || '').slice(0, RESUME_MAX); };
            rd.readAsText(f);
        });
    });
}
