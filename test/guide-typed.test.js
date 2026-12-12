// After the check, a typed line is skills, a greeting or a question. "hi" must never be saved as a skill.  Run:  node test/guide-typed.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
(async () => {
    const { typedKind, parseSkills } = await import('../public/js/features/guide/guide.engine.js');
    // greetings are answered for free, locally
    ['hi', 'Hi!', 'hello', 'hey', 'Namaste', 'good morning', 'thanks', 'ok'].forEach(q => assert.strictEqual(typedKind(q), 'hello', q));
    // clear questions go to the AI
    ['What should I learn first?', 'how do I prepare for the interview', 'Can you suggest a project for me', 'Power BI?', 'Which is better, SQL or Python?',
        'ಡೇಟಾ ಅನಾಲಿಸ್ಟ್ ಕೆಲಸಕ್ಕೆ ನಾನು ಮೊದಲು ಏನು ಕಲಿಯಬೇಕು', 'मुझे पहले क्या सीखना चाहिए'].forEach(q => assert.strictEqual(typedKind(q), 'question', q));
    // skills stay skills, including short and odd ones
    ['SQL', 'SQL, Excel', 'python and excel', 'Power BI', 'help desk', 'C++', 'R', 'Photoshop; Illustrator', 'none'].forEach(q => assert.strictEqual(typedKind(q), 'skills', q));
    assert.deepStrictEqual(parseSkills('SQL, Excel'), ['SQL', 'Excel']);
    // wiring: the post-check step asks typedKind first and sends questions to the AI
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'features', 'guide', 'guide.view.js'), 'utf8');
    assert(src.includes('typedKind(t)') && /kind === 'question'[\s\S]{0,200}aiAnswer\(id, t\)/.test(src), 'guide.view.js sends questions to the AI');
    assert(src.indexOf('typedKind(t)') < src.indexOf('const add = parseSkills(t)'), 'the check comes before skills are added');
    console.log('guide-typed: all checks passed');
})().catch(e => {
    console.error('FAIL', e.message);
    process.exit(1);
});
