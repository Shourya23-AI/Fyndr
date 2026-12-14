// Small cards for real listings that match an AI answer. Nothing is shown when nothing matches.
const COMMON = new Set('the and for with job jobs intern internship internships course courses fresher trainee junior senior associate how what should can your you get prepare interview resume skill skills first next learn build want about'.split(' '));
const words = s => String(s || '').toLowerCase().split(/[^a-z0-9+#]+/).filter(w => w.length > 2 && !COMMON.has(w));

// live = what the server matched (it has the listings only when run with `node server.js`). Otherwise match here, on title words.
export function matchOpenings(listings, live, question, role, max = 3) {
    const all = Array.isArray(listings) ? listings : [];
    const ids = (Array.isArray(live) ? live : []).map(x => x.id);
    const found = ids.map(id => all.find(l => l.id === id)).filter(Boolean);
    if (found.length) {
        return found.slice(0, max);
    }
    if (Array.isArray(live)) {
        return []; // the server looked through Fyndr's listings and found none for this question: show no cards (no guessing from title words)
    }
    const want = new Set(words(question + ' ' + (role || '')));
    return all.map(l => [words(l.title).filter(w => want.has(w)).length, l]).filter(([n]) => n > 0)
        .sort((a, b) => b[0] - a[0]).slice(0, max).map(([, l]) => l);
}
export function matchCards(items, esc) {
    const apply = l => {
        if (l.links) { // a built-in search entry is not an opening: Open only
            return '';
        }
        if (l.source === 'import') {
            return /^https:\/\//i.test(l.applyUrl || '') ? `<a class="gd-link" href="${esc(l.applyUrl)}" data-act="extclick" target="_blank" rel="noopener noreferrer nofollow">Apply</a>` : '';
        }
        return `<button type="button" class="gd-link" data-act="apply" data-id="${esc(l.id)}">Apply</button>`;
    };
    return !items.length ? '' : `<div class="gd-match" role="group" aria-label="Matching openings">${items.map(l => `<div class="gd-mc"><b>${esc(l.title)}</b><span>${esc([l.orgName, l.location].filter(Boolean).join(', '))}</span><div class="gd-links"><button type="button" class="gd-link" data-act="view" data-id="${esc(l.id)}">Open</button>${apply(l)}</div></div>`).join('')}</div>`;
}
