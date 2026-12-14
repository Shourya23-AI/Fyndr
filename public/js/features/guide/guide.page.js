import { $ } from '../../core/dom.js';
import { S } from '../../core/state.js';
// The Guide page (#/guide, the "Guide" tab beside Library): the career guide chat on a page of its own.
// It used to sit on the signed-in home page (member.js). Students only: organizations and staff are sent to their dashboard by the router.
// Set in the same typefaces as the home page (the .mh class, see css/components/member.css).
const JOBS = ['Data Analyst', 'Web Developer', 'UI/UX Designer', 'Digital Marketer', 'Cyber Security Analyst', 'Accountant'];
const ASKS = ['How do I write my first resume?', 'Which skills should I learn first?', 'How do I prepare for an interview?', 'How can I spot a fake job offer?'];
const side = (title, items) => `<aside class="gd-side"><h2>${title}</h2>${items.map(x => `<button type="button">${x}</button>`).join('')}</aside>`;
export function guideView() {
    const me = S.me;
    if (!me || me.role !== 'user') {
        location.hash = '#/dashboard';
        return;
    }
    $('#app').innerHTML = `<div class="lp mh mh-guide-page"><header class="container mh-guide-top"><h1>Career guide</h1></header>
<div class="gd-wrap">${side('Popular dream jobs', JOBS)}<section class="container lp-guide" id="guide" aria-label="Career guide"></section>${side('Try asking', ASKS)}</div></div>`;
    // a tap fills the box; the student presses send
    document.querySelectorAll?.('.gd-side button').forEach(b => {
        b.onclick = () => {
            const i = $('#gd-in');
            if (i) {
                i.value = b.textContent;
                i.focus();
            }
        };
    });
    import('./guide.view.js').then(m => m.mountGuide(me)).catch(() => { });
}
