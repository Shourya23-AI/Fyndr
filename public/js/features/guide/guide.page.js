import { $ } from '../../core/dom.js';
import { S } from '../../core/state.js';
// The Guide page (#/guide, the "Guide" tab beside Library): the career guide chat on a page of its own.
// It used to sit on the signed-in home page (member.js). Students only: organizations and staff are sent to their dashboard by the router.
// Set in the same typefaces as the home page (the .mh class, see css/components/member.css).
export function guideView() {
    const me = S.me;
    if (!me || me.role !== 'user') {
        location.hash = '#/dashboard';
        return;
    }
    $('#app').innerHTML = `<div class="lp mh mh-guide-page"><header class="container mh-guide-top"><h1>Career guide</h1></header>
<section class="container lp-guide" id="guide" aria-label="Career guide"></section></div>`;
    import('./guide.view.js').then(m => m.mountGuide(me)).catch(() => { });
}
