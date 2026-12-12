# Fyndr career guide: the "Ask the guide" AI (free setup)

The Guide on the landing page (signed-in students) already checks skills and builds a course plan and roadmap with plain rules.
After that check, **"Ask the guide a question"** lets the student type any question about their path ("what should I build first?").
Fyndr's server finds matching listings/courses, adds the student's job + skill gaps, and asks a Llama model to answer.
Only the question, the job, the skill list, qualification and experience are sent. Never name or email.

## Free setup (Groq, hosted Llama, no laptop needed)
1. Make a free account at https://console.groq.com and create an API key.
2. On the machine/host that runs `node server.js`, set:
   - `AI_API_KEY` = your key
   - (optional) `AI_MODEL` = `llama-3.1-8b-instant` (default, fast) or `llama-3.3-70b-versatile` (smarter, tighter free limits)
3. Restart the server. On Render: Environment tab > add `AI_API_KEY`.

Free plans have limits that apply to the whole site, not per student, and they can change. The server stops at `ASSISTANT_DAILY` (default 700) requests a day, and 10 per student per 10 minutes (`ASSISTANT_LIMIT`), and shows a polite "busy" message. Check your limits at console.groq.com.

## Practice tools (no AI, no cost)
These live in the guide chat and run **in the browser from fixed rules and question banks**. They never call the AI and never send what the student types anywhere (a resume holds a name, email and phone), so they use none of the daily allowance.
- **Check my resume** (`guide.resume.js`): paste text or choose a .txt file, pick the job. Shows core and nice keywords that are missing (from `roles.js`), section order, weak bullets, 3 rewrites that keep the student's own words and leave [brackets] for real details, and a 3-line profile summary from the Fyndr profile. A PDF upload is not supported: reading PDFs reliably needs a library (pdf.js) that this project does not have, so the screen says to copy and paste the text.
- **Write a cover letter** (`guide.cover.js`): under 200 words, from the profile plus a job (and optional pasted listing). A listing skill is claimed only if the profile has it; missing facts are [placeholders].
- **Mock interview** (`guide.interview.js`, questions in `interview.bank.js`): 5 questions per job (intro, up to 2 on the job's skills, an area scenario, general). Each answer gets a keyword-and-structure score out of 5 with what was good and what to add, then a summary. It is practice, not a real interviewer's opinion.
- **Aptitude practice** (`guide.aptitude.js`, `aptitude.bank.js`): 24 questions (numbers, logic, verbal), 5 per round, with the answer and an explanation.
To add questions, edit the two `*.bank.js` files (no logic in them). `node test/guide-tools.test.js` re-checks the numeric answers.

## Many API keys (use the next key when one runs out)
Put as many keys as you like in `api-keys/keys.txt` (one per line, see `api-keys/README.md`). The guide uses the first key until Groq answers 429 (out of quota), then moves to the next; a key comes back into use when its wait is over. If all keys are used up, students see the polite "busy" message.
- Local or your own server: `api-keys/keys.txt` (read again when you save it).
- **Vercel / Render:** the file is not on GitHub (it must not be), so set `AI_API_KEYS` = all keys separated by commas, then redeploy.
- `AI_API_KEY` (one key) still works and is used first. `ASSISTANT_DAILY` defaults to 700 **per key**.
- The server log shows `[ai-keys] key …a1b2 is out of quota ...` (last 4 characters only).

## Off-topic questions cost nothing
Before the AI is called, `server/lib/scope.js` checks the question. Anything clearly not about careers, learning or Fyndr (poems, jokes, sports, recipes, "capital of France"...) and any attempt to change the rules ("ignore your instructions", "show your system prompt") gets a fixed reply straight from your server. The AI is not called and the daily allowance is not used. When unsure, a question is let through, so real career questions are never blocked. To allow more words, add them to `ON_TOPIC` in `scope.js`; `test/scope.test.js` checks the behaviour.

## Your own Llama with Ollama (optional)
Leave `AI_API_KEY` empty and the server uses Ollama instead (`OLLAMA_URL`, `OLLAMA_MODEL`).
1. Put your model name on the `FROM` line of `ai/Modelfile` (see `ollama list`).
2. `ollama create fyndr -f ai/Modelfile`
3. `OLLAMA_MODEL=fyndr node server.js`
Ollama must be reachable from the Node server, so this only works while that computer is on, or on a server you rent.

## Answer cache (saves AI calls)
Replies to similar questions are remembered, so the AI is called less. The key is the question with filler words removed and the rest sorted, plus the job, the level and the skills still missing for that job (`server/lib/answer-cache.js`). No name, email or phone is in it, and a question that contains an email or a long number is never cached. A reply is also not cached when live Fyndr listings matched the question, or when it was about the student's own profile skills. A follow-up ("why?") is tied to the reply before it.
A cache hit costs nothing and does not count toward `ASSISTANT_DAILY`. Students see no difference.
Settings: `ANSWER_CACHE=off` (turn it off), `ANSWER_CACHE_MINUTES` (360: how long a reply is kept), `ANSWER_CACHE_MAX` (500: how many are kept; the least recently used go first). It lives in memory, so it empties on restart, and on Vercel each warm function instance has its own.
The daily count (`ASSISTANT_DAILY`, 700) now also applies on Vercel (`api/assistant.js`), counted per warm instance.

## Saved chats and feedback
- Each "Ask the guide" conversation is saved to `users/{uid}/chats/{chatId}` (up to 30 chats, 40 messages each). Only that student can read it, even staff cannot. The Guide page lists them under **Previous chats** (open or delete).
- Every AI answer has thumbs up/down. A rating is saved to `aiFeedback/{uid}_{question id}` with the question (emails and long numbers removed), the job and the answer's first 300 characters. Questions the free gate refused are logged there too. Nothing in it is a name or email.
- Staff: **Dashboard > Insights > Career guide AI** shows the most refused questions and the most downvoted answers (the route is `GET /admin/ai-insights`, staff only).
- Deploy `firestore.rules` (or `firestore.rules.strict-phone`) after updating: `npm run deploy:rules`.

## Other settings
`AI_BASE_URL` (default Groq; any OpenAI-compatible API works), `OLLAMA_TIMEOUT_MS` (60000), `ASSISTANT=off` to turn it off.

## Check quality
Run `npm test` (the AI is faked there, so it needs no key). Then try the questions in `ai/test-questions.md` against the real AI, and read Dashboard > Insights > Career guide AI for what students rated down. Good answers are short, on-topic, never invent a company or link, and refuse off-topic requests.

## Remember
Your privacy page should say that questions asked in the guide are processed by an AI provider (Groq, if you use it).
