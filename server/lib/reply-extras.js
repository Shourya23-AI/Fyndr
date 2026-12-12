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
module.exports = { extras, deltas, LANG };
