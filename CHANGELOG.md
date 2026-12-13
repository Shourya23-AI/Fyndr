# Changelog

Versions follow [Semantic Versioning](https://semver.org): MAJOR.MINOR.PATCH. MAJOR = a change that breaks existing data or API callers
(then a new `/api/v2` is added and `/api/v1` keeps working), MINOR = new features, PATCH = fixes. Change `version` in `package.json`; `/readyz` shows it.

## 1.2.0 (production hardening, in progress)
### Fixed: the guide's AI could not see the site's listings on Vercel
- On Vercel the AI function never had any listings (it always answered with no Fyndr data and no Open/Apply cards). It now reads the approved listings from Firestore (public by the existing rules, so no key and no rules change), drops expired ones, matches them to the question, tells the AI about them and returns their ids for the cards (`server/lib/live-listings.js`, `server/lib/match.js`). Both hosts share one matcher. Settings `AI_LISTINGS_MINUTES` (60) and `AI_LISTINGS_MAX` (1000). If Firestore cannot be read the AI answers without listings.
- `test/vercel-assistant.test.js` (25 checks) runs the real function against a fake Firestore and a fake AI.
### Added: career guide AI, Part 5 (quality)
- `ai/test-questions.md` grows from 9 to 40 rows in a table (kind, area, job, what to type, what a good result is): every feature of Parts 1 to 4, off-topic refusals, prompt-injection attempts (also hidden inside a pasted job post) and pay traps ("which company pays 50 LPA", a role with no checked pay figure).
- New `test/ai-questions.test.js` reads that table and checks the free parts with a fake AI: 40 rows, every feature covered, refusals cost no AI call, a repeated question comes from the cache, and every ask/trap row reaches the AI with the no-invent rules and pay only where a checked figure exists.
- `ai/README.md`: one table of all settings, what each guide feature does and where it lives, a "if the AI does not answer on Vercel" checklist, Node-vs-Vercel differences, and a step-by-step quality check.
- Fixed: after the check, a typed greeting or question ("hi", "what should I learn first?") was saved as a skill. A greeting now gets a free reply and a clear question goes to the AI (`typedKind`, `test/guide-typed.test.js`).
- Fixed: on the Node server "What is the capital of France?" was not refused for free, because "capital" is a word in the course "Private Equity and Venture Capital". A short list of never-career phrases (`SURELY_OFF` in `scope.js`) now wins over a title word. Service-worker cache label v68.
### Added: Part 3 of the improvement plan, step 3 of 3: empty, error and loading states (`docs/ROADMAP.md`)
- New shared helpers (`features/states/states.js`): an empty state always has a title, a sentence of why, and buttons for what to do next; an error state shows plain words (never the raw error text), is announced to screen readers, and has **Try again**.
- **A page that fails to load no longer leaves the grey skeleton on screen forever.** The router now replaces it with the error state and a Try again button (`retry` re-runs the route).
- Empty states that used to be a dead end now point somewhere: dashboard Applications ("Browse jobs and internships"), Qualified for interview, Saved (heart explained, links to jobs and courses), Shared with organizations, Skills ("Add your skills"), For you ("Add skills", "Browse everything"), Groups ("Create a group", "Join a community"), and the organization dashboard's My listings and Applicants (what has to happen first).
- `table()` takes an optional empty message. Loading text is announced (`role="status"`). The notifications page gets a page-shaped placeholder instead of the home skeleton.
- `test/states.test.js` (19 checks). Service-worker cache label v62. **Part 3 is complete.**
### Added: Part 3 of the improvement plan, step 2 of 3: notifications (`docs/ROADMAP.md`)
- A bell in the header (candidates only) with an unread count, and a new page `#/notifications` (`features/notifications/`).
- **Application updates:** when an organization moves one of your Fyndr applications to reviewing, interview, accepted or not selected, you get a notice that says what it means.
- **New-match alerts:** a listing posted since your last check that fits your profile at "good" or better (the same engine as For you) is announced. At most three single notices per check, then one "and N more" notice. A switch on the page turns match alerts off; application updates stay on.
- Works out of data you can already read, so **no backend and no Firestore rules change** (nothing to publish). The inbox lives on this device (`fyndr-inbox:<account>`, newest 50, rebuilt field by field when read). The first check only records where things stand, so nobody gets a pile of old news. It looks at most every 10 minutes, in the background, and a failed check is just retried later. "Check now" forces one.
- Empty state says what you will see here and what to do next (finish profile, browse jobs).
- `test/notify.test.js` (32 checks): status changes, the real match engine, de-duplication, caps, storage per account and distrust of stored data, escaping, no inline handlers, bell, wiring. Service-worker cache label v61.
- Note: because the inbox is per device, a notice shows on the device that was open when the change was noticed. Server-side notices would need a Firestore rule and are left for a later step.
### Added: Part 3 of the improvement plan, step 1 of 3: guided first-run profile setup (`docs/ROADMAP.md`)
- A new account no longer lands on one long form. `#/profile` now opens a four-step setup: **Education**, **Skills**, **Goals**, **Intro** (`features/onboarding/`). A progress bar and the step list show where you are, and a live "Profile N% complete" number uses the same nine checks as the server, so it never disagrees with what is saved. Each step names exactly which field is missing instead of a generic error, keyboard and screen readers get the new step's heading and the first wrong field, and one-tap skill suggestions help people who do not know what to type.
- What you typed is kept on this device while you go (`fyndr-setup:<account>`), so a reload or a closed tab resumes on the same step. The draft is cleaned on the way back in and removed after saving.
- It saves through the same `PUT /api/profile` as before (no backend or Firestore rules change), then ends on **your profile page** with a welcome note.
- The profile page now starts with a progress card: the % complete, a bar, and what is still worth doing (verify phone, upload a resume, add a photo, write an intro), each with a button that takes you to the right box. Finished items are ticked. Once everything is done it says so.
- The old all-in-one onboarding form inside `profile.view.js` is gone; editing a profile (Basic info card + the education/skills form) is unchanged.
- `test/setup-flow.test.js` (66 checks): the rules and the draft, the markup of every step and of the progress card (including no inline handlers, for the CSP), the preview % against the server's `completion()`, and the real save on both backends (Firestore mock and Node server). Service-worker cache label v60.
### Changed: Part 2 of the improvement plan, phone.email hardening (no Firebase Phone Auth, no paid plan)
- Friendly messages for phone.email failures (`features/phone/phone.errors.js`). "Technical details" now shows the return address we asked phone.email for and what the phone.email dashboard must contain. The Node server limits `/api/phone/verify` to 10 attempts per hour per account (429 `PHONE_RATE`).

### Added: Part 1 of the improvement plan, one address and safe deploys (`docs/ROADMAP.md`, `docs/DEPLOY.md`)
- The only address is `https://fyndr-bmsit.vercel.app`; `fyndr-2rjv.vercel.app` redirects to it (`vercel.json` + `boot.js`). Phone verification refuses to start on any other `*.vercel.app` address and says why.
- Every Vercel deploy stamps its own service-worker cache name (`scripts/stamp-build.js`). `firestore.rules` is published automatically on change (`.github/workflows/deploy-rules.yml`, needs the `FIREBASE_TOKEN` secret) or with `npm run deploy:rules`. New `test/domain.test.js` keeps the address consistent.

### Changed: one phone number can now be used by up to 5 accounts
- Before, a verified number could belong to one account only. `phones/{digits}` is now `{ uids: [...], at }` (older `{ uid, at }` claims still work and are upgraded when a second account joins). A 6th account gets "This phone number is already used by 5 accounts, the maximum" (code `PHONE_LIMIT`). Changed in `firestore.rules` (and the strict variant), `fire-api.js`, `functions/phone.js` and the Node server (`PHONE_MAX_ACCOUNTS`, default 5). Deleting an account only removes the number when it was the last account on it. **Publish the new `firestore.rules`.**

### Added: phone verification explains itself when the phone.email window closes without a result
- Reported: the phone.email window closes after pressing Continue, but the number is not verified. That hand-over happens inside phone.email's own page, so it can only be seen from the browser. Every attempt now keeps a short trail (window opened, window closed, result received, callback page opened with or without a result and an opener, server check, or "this page cancelled the attempt"). It is shown under **Technical details** on the phone page when an attempt fails or stalls.
- If the window stays closed for 4 seconds and nothing came back, the page says so and offers Cancel and start again (before, it kept saying "Finish in the popup" for ever). A closed window is only reported, never acted on, so a browser that wrongly reports "closed" cannot break a working attempt.
- `test/phone-popup.test.js` covers the popup hand-over, blocked popups, the stall report, cancelling, the trail and the callback page.
### Added: edit your profile (Basic info card)
- `#/profile` now starts with a **Basic info** card: change your name, photo, headline and about text, and see your sign-in email, verified phone (masked) and member-since date. It saves on its own (`PUT /api/profile/basic`), so you no longer have to fill in every required education field just to fix a name. Before, the name could not be changed at all.
- The long form below it is now "Education, skills and preferences". It no longer contains photo, headline or about (first-time setup still does, as one step), and saving it keeps whatever the Basic info card saved.
- The rules (name 2-80 characters with letters, headline 100, about 500, no angle brackets or control characters in the name) live in one file, `features/profile/basics.rules.js`, used by the browser/Firestore mode and the Node server. No Firestore rules change was needed (the owner could already write `name` and `profile`). `test/profile-edit.test.js` covers the rules, both backends and the "big form keeps headline and about" behaviour.
### Fixed: phone verification in Firefox/Zen and on phones
- The login went through phone.email in the same tab for Firefox-based browsers and phones. phone.email's own page needs the window that opened it (`window.opener`) to finish, so it failed with `TypeError: window.opener is null` and the number was never verified. Phone verification now always opens phone.email in a popup/new tab straight from the click (`startLogin` in `phone-email.js`); the same-tab mode is gone. If the browser blocks the popup, the page says to allow pop-ups and press the button again. The service-worker cache label was bumped so visitors get the new script.
### Changed: landing page for signed-in members
- People who are signed in now get their own landing page (`features/home/member.js`): a welcome, next steps, the career guide, quick links to every section and a phone-verification reminder, with no sign-up or sign-in buttons. Signed-out visitors still see the original page.
### Added: career guide, typos and live links
- The dream job now survives typos ("sofware enginer", "data scintist", "mechnical engineer", "datascientist"): a misspelt word is matched to the closest known job word (a swap of two letters counts as one mistake, a tie is settled by which sentence matches a job best), and the guide asks "I read that as Software Developer. Is that the job you mean?" before going on. Unknown jobs are still not guessed. `editDistance` / `correctTypos` in `guide.engine.js`.
- The roadmap checks the Library's open catalogs (Open Library, Project Gutenberg, Google Books, Internet Archive) for the first book of each step and links straight to a free, preview or borrow copy when one exists (`bestCopy` in `guide.books.js`, `live()` in `guide.view.js`). The roadmap's "Find ... openings" button opens the jobs page already searching for the dream job.
### Changed: new landing page for signed-out visitors
- The hero now starts with the dream job: "I want to be a ..." plus six example jobs. Typing a job (or tapping an example) scrolls to the career guide and sends it, so the guide begins with the job already answered (`startWith` in `guide.view.js`, `guide-start` action and `dream` form in `guide.actions.js`).
- A worked example result (marked as an example) replaces the stock photo and the rotating card. New sections: how it works (4 steps), honest labels with the example listing card, the numbers, and a short closing call to action. Removed the scrolling ticker, the sign-up-opening search box, the category buttons that opened sign-up, the oversized wordmark and the gradient-clipped headline and float animations. One entrance animation only (off for reduced motion). `test/landing.test.js` checks the markup.
### Added: career guide, part 3 of 3 (books and the 3-phase roadmap)
- After the course plan the guide offers a roadmap in three phases: Foundations, Tools and Projects, with the courses from part 2, 1 or 2 books per skill, rough weeks per phase and a project idea for the job's field. Books are a hand-made list of well-known titles (`guide.books.js`), each with a Library search and other places to find it; Fyndr has not checked availability, and the screen says so. A skill with no pick gets a Library search instead.
- Save (this device only, `localStorage` key `fyRoadmap`, read back through a checker) and Share (the phone's share sheet, else copy as plain text, else a box to copy from). "Open my saved roadmap" appears in the chat when one is saved. `features/guide/guide.roadmap.js`.
### Added: career guide, part 2 of 3 (course plan)
- After the readiness check the guide offers a step-by-step course plan: up to 6 skills, core before nice-to-have, foundations first, 1 or 2 catalog courses per skill (free ones first) with buttons to each learning site. Skills with no catalog topic fall back to search links. `features/guide/guide.courses.js`.
### Added: career guide, part 1 of 3
- Landing page: a chat that asks for your dream job, checks your qualification, field, experience and skills (from your profile when signed in, or by asking four quick questions) and shows a readiness check: skills you have, partly have, still need, plus what to learn first. Rules run in the browser (`public/js/features/guide/`); nothing typed is sent anywhere. Parts 2 (courses) and 3 (books and the 3-step plan) follow.
### Security
- Content-Security-Policy: `script-src` no longer allows `'unsafe-inline'`. The two inline scripts and the font `onload` moved to `public/boot.js`, the role `onchange` and the landing search `onsubmit` became delegated listeners, `phone-callback.html` and `app.html` use script files, and `phone-callback.html` has its own strict policy. `test/csp.test.js` fails if an inline script or `on...=""` handler comes back.
### Performance
- The two catalogs (about 1.8 MB) are no longer downloaded on the first visit; they are fetched when first used.
### Housekeeping
- `security.txt` renewed (expires 2027-10-15). Service worker cache label v31.

## 1.1.1
### Fixed
- Tracker (Dashboard > Tracker): rewrote its styles. The five stage columns now sit in one row (swipe sideways on phones) instead of wrapping with "Closed" alone on a second row; buttons no longer stretch across the whole card; cleaner "Add an opening" form, follow-up banner, inputs and focus rings (light and dark).
- Service worker cache label bumped (v30) so visitors get the new stylesheet instead of the cached old one.

## 1.1.0
### Added
- Reliability: the app now times out hung requests, retries safe ones with exponential backoff + jitter, and stops hammering a server that is down (circuit breaker).
- `/readyz` readiness probe next to `/healthz`; graceful draining on shutdown; load shedding above `MAX_INFLIGHT`; slow-loris timeouts.
- Observability: request ids (`X-Request-Id`, shown as "ref ..." on server errors), one JSON log line per API call, `/metrics` with counts, p50/p95/p99 latency, memory.
- `/api/v1/...` address and `X-API-Version` header.
- Data safety: schema versions with migrations (`server/db/migrate.js`), daily backups (7 kept), never overwriting an unreadable `data.json`.
- Server-side phone check (Cloud Function in `functions/`, opt-in) and `firestore.rules.strict-phone`.
- Nightly sweep (expired listings, retention), uptime alert workflow, `firebase.json`, runbook / SLO / postmortem documents, fault injection for rehearsals (`CHAOS_ERROR_RATE`).
### Fixed
- Multi-byte text corruption in large requests, logout storm when Google certificates are briefly unreachable, admin dashboard read-quota drain, expired listings staying visible,
  rejected organizations keeping live listings, files left on disk after account deletion, N+1 scans in organization pages.

## 1.0.0
- First version.

## Guide AI, part 1: cheaper and less forgetful
- Answer cache for similar questions (cache hits do not use the daily allowance); the AI prompt no longer includes the student's name or place.
- Saved "Ask the guide" chats with a Previous chats list (open / delete), owner-only in firestore.rules.
- Thumbs up/down on every AI answer; refused questions are logged; staff view on Dashboard > Insights.

## Vercel fix
- Vercel was deploying the Node server (server.js) as a function and every page failed. Added .vercelignore, "framework": null in vercel.json, Node 22.x, and test/vercel-config.test.js.

## Many AI keys
- api-keys/keys.txt, AI_API_KEYS and AI_API_KEY form a key pool (server/lib/api-keys.js): the next key is used when one runs out of quota or is rejected. Daily allowance is 700 per key.

## Guide AI, part 2: resume and interview help
- Check my resume (+ 3-line profile summary), cover letter writer, mock interview (5 questions, score out of 5, summary) and aptitude practice, all inside the guide chat, all rule-based so they use no AI calls and send nothing out.
