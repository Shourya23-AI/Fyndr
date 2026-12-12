// Red flags in a pasted job post. Runs in the browser only: free, and nothing is sent anywhere.
const RULES = [
    [/(registration|security|training|processing|application|verification|joining|interview)\s*(fee|deposit|charges?)|refundable (amount|deposit)|pay (a |an )?(rs\.?|inr|₹)/i, 'Asks you for money. Real employers do not charge you to hire you.'],
    [/@(gmail|yahoo|outlook|hotmail|rediffmail|proton(mail)?)\./i, 'Uses a free email address instead of a company one.'],
    [/(rs\.?|inr|₹)\s*[\d,]{3,}\s*(-\s*[\d,]+\s*)?(per|a|\/)\s*(day|hour)|\b([2-9]\d|\d{3})\s*lpa\b|earn .{0,30}(daily|from home)/i, 'Promises pay that is unusually high for a fresher or for simple work.'],
    [/no interview|guaranteed (job|selection|placement)|direct (joining|selection)/i, 'Promises a job without a real selection process.'],
    [/\b(otp|aadhaa?r|pan card|bank (details|account)|cvv|upi pin)\b/i, 'Asks for sensitive documents or banking details early.'],
    [/urgent(ly)?|limited (seats|slots)|within 24 hours|today only/i, 'Pushes you to act fast.'],
    [/bit\.ly|tinyurl|forms\.gle|t\.me\//i, 'Uses a short or anonymous link.']
];
export function scamCheck(text, listings = []) {
    const s = String(text || '').slice(0, 5000);
    const flags = RULES.filter(([re]) => re.test(s)).map(([, why]) => why);
    const site = /https?:\/\/(?!(bit\.ly|tinyurl|forms\.gle|t\.me))|www\.|@(?!gmail|yahoo|outlook|hotmail|rediff|proton)[a-z0-9-]+\./i.test(s);
    if (/whats\s?app|telegram/i.test(s) && !site) {
        flags.push('Only offers a personal chat app to contact them.');
    }
    if (!site && !/\b(pvt|private limited|ltd|llp|inc)\b/i.test(s)) {
        flags.push('Gives no company details you can check.');
    }
    const low = s.toLowerCase();
    const known = [...new Set(listings.filter(l => l.source !== 'import' && String(l.orgName || '').length > 3 && low.includes(l.orgName.toLowerCase())).map(l => l.orgName))].slice(0, 3);
    return { flags, known };
}
export const scamForm = `<form class="gd-card gd-tool" data-form="guide-scam"><h3>Scam check</h3><p class="desc">Paste the job post or message. It is checked in your browser only.</p><textarea name="post" rows="6" maxlength="5000" required aria-label="Job post or message"></textarea><button class="button">Check it</button></form>`;
export const scamHtml = ({ flags, known }, esc) => `<div class="gd-card gd-tool"><h3>${flags.length ? flags.length + ' red flag' + (flags.length > 1 ? 's' : '') : 'No common red flags found'}</h3>${flags.length ? `<ul>${flags.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${known.length ? `<p>This names ${esc(known.join(', '))}, which has a listing on Fyndr. Scammers copy real names, so apply through that listing.</p>` : ''}<p class="desc">This is guidance, not proof. Never pay to get a job.</p></div>`;
