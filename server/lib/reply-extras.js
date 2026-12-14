// Extra lines for the AI (language, pay) and the reader for the provider's stream.
const { source, pay } = require('./salary.json');
const LANG = { hi: 'Hindi', kn: 'Kannada' };
const extras = (guide, lang) => {
    const p = guide && pay[guide.role];
    return (p ? `\nTypical fresher pay for ${guide.role}: about Rs ${p[0]} to ${p[1]} lakh a year. If pay is asked, say it is approximate and name the source: ${source}. Give no other pay figure.` : '')
        + (LANG[lang] ? `\nReply in ${LANG[lang]}.` : '');
};
async function* deltas(body) {
    const dec = new TextDecoder();
    let buf = '';
    for await (const c of body) {
        const lines = (buf + dec.decode(c, { stream: true })).split('\n');
        buf = lines.pop();
        for (const l of lines) {
            const d = l.startsWith('data:') ? l.slice(5).trim() : '';
            if (d === '[DONE]') {
                return;
            }
            let t = '';
            try {
                t = d ? JSON.parse(d).choices?.[0]?.delta?.content : '';
            } catch { }
            if (t) {
                yield t;
            }
        }
    }
    throw new Error('stream cut off');
}
// An NVIDIA key (nvapi-...) goes to NVIDIA with Nemotron Ultra. Any other key keeps the configured provider.
// Thinking is off: with it on, a 400-token answer can be used up by reasoning and come back empty.
const provider = (key, base, model) => (String(key).startsWith('nvapi-')
    ? { url: 'https://integrate.api.nvidia.com/v1/chat/completions', timeout: 55000, extra: { model: process.env.NVIDIA_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b', chat_template_kwargs: { enable_thinking: false } } }
    : { url: base + '/chat/completions', timeout: 25000, extra: groqExtra(RETIRED.test(model) ? BEST : model) });
// Groq retired the old Llama models (Aug 2026). An old AI_MODEL setting is swapped for a current one.
const RETIRED = /llama-3\.(1-8b-instant|3-70b-versatile)/, BEST = 'openai/gpt-oss-120b', SPARE = 'openai/gpt-oss-20b';
const groqExtra = model => (/gpt-oss/.test(model) ? { model, reasoning_effort: 'low', include_reasoning: false } : { model });
// If the main model is missing or failing, ask once more with the smaller one.
async function post(url, init) {
    const r = await fetch(url, init);
    if (r.ok || !url.includes('groq.com') || !(r.status === 404 || r.status === 400 || r.status >= 500)) return r;
    return fetch(url, { ...init, body: JSON.stringify({ ...JSON.parse(init.body), ...groqExtra(SPARE) }) });
}
module.exports = { post, extras, deltas, provider, LANG };
