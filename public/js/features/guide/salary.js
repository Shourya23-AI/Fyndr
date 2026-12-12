// Approximate fresher pay. Only roles with a figure found in the source are listed: never guess. Keep equal to server/lib/salary.json.
export const SALARY = {"source": "AmbitionBox 0-1 year figures as reported by Masai School, read 1 Dec 2026", "pay": {"Software Developer": [5.2, 5.7, "Associate Software Engineer"], "Data Analyst": [4.7, 5.2, "Associate Data Analyst"], "Business Analyst": [3.8, 4.2, "Junior Business Analyst"], "Digital Marketer": [2.5, 2.8, "Digital Marketing Executive"], "SEO Specialist": [2, 2.2, "SEO Executive"], "Customer Support Executive": [2.5, 2.8, "Customer Support Executive"], "Sales / Business Development Executive": [2.7, 3, "Sales Executive"]}};
export const payText = title => {
    const p = SALARY.pay[title];
    return p ? `Typical fresher pay: about \u20b9${p[0]} to ${p[1]} lakh a year (approximate, self-reported, for \u201c${p[2]}\u201d). Source: ${SALARY.source}.` : '';
};
