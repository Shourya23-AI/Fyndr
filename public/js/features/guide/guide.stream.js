// Reads the streamed answer: one JSON object per line, { t } pieces and then { done, reply }.
export async function readStream(body, onText) {
    const reader = body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    let text = '';
    for (;;) {
        const { value, done } = await reader.read();
        const lines = (buf + (value ? dec.decode(value, { stream: true }) : '')).split('\n');
        buf = lines.pop();
        for (const l of lines.filter(Boolean)) {
            const m = JSON.parse(l);
            if (m.done) {
                return m;
            }
            text += m.t || '';
            onText(text);
        }
        if (done) {
            throw new Error('The answer was cut off.');
        }
    }
}
