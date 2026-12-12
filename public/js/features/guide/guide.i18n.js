// Hindi and Kannada for the guide's main fixed messages and AI answers.
export const LANGS = [['en', 'English', 'en-IN'], ['hi', 'हिन्दी', 'hi-IN'], ['kn', 'ಕನ್ನಡ', 'kn-IN']];
const T = {
    en: { hello: 'Hi! I am the Fyndr career guide.', job: 'What is your dream job? Type it below, or tap an example.', ask: 'Ask me anything about this path.', refused: '', fail: 'The guide could not answer right now.' },
    hi: { hello: 'नमस्ते! मैं Fyndr करियर गाइड हूँ।', job: 'आप कौन-सी नौकरी करना चाहते हैं? नीचे लिखें या कोई उदाहरण चुनें।', ask: 'इस रास्ते के बारे में कुछ भी पूछें।', refused: 'मैं सिर्फ़ करियर और पढ़ाई से जुड़े सवालों में मदद कर सकता हूँ।', fail: 'गाइड अभी जवाब नहीं दे सका।' },
    kn: { hello: 'ನಮಸ್ಕಾರ! ನಾನು Fyndr ವೃತ್ತಿ ಮಾರ್ಗದರ್ಶಿ.', job: 'ನಿಮಗೆ ಯಾವ ಕೆಲಸ ಬೇಕು? ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಉದಾಹರಣೆ ಆರಿಸಿ.', ask: 'ಈ ದಾರಿಯ ಬಗ್ಗೆ ಏನು ಬೇಕಾದರೂ ಕೇಳಿ.', refused: 'ನಾನು ವೃತ್ತಿ ಮತ್ತು ಕಲಿಕೆಯ ಪ್ರಶ್ನೆಗಳಿಗೆ ಮಾತ್ರ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.', fail: 'ಮಾರ್ಗದರ್ಶಿ ಈಗ ಉತ್ತರಿಸಲಾಗಲಿಲ್ಲ.' }
};
export function getLang() {
    try {
        const v = localStorage.getItem('fyLang');
        return T[v] ? v : 'en';
    } catch {
        return 'en';
    }
}
export function setLang(v) {
    try {
        localStorage.setItem('fyLang', v);
    } catch { }
}
export const t = key => T[getLang()][key];
