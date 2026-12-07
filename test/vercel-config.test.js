// Vercel must serve public/ + api/ only. If it deploys the Node server (server.js) as a function, every page fails with
// "No exports found in module server.cjs". These checks keep that from coming back.  Run:  node test/vercel-config.test.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('  FAIL', n)); };

const v = JSON.parse(read('vercel.json'));
ok(v.framework === null, 'vercel.json: framework is null (a static site plus api/, not Express)');
ok(v.outputDirectory === 'public', 'vercel.json: the site is served from public/');
const ignore = read('.vercelignore').split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#'));
ok(ignore.includes('server.js') && ignore.includes('server/index.js'), '.vercelignore: the Node server is not deployed to Vercel');
ok(JSON.parse(read('package.json')).engines.node === '22.x', 'package.json: Node 22 (same as the Dockerfile and CI)');
ok(/FROM node:22/.test(read('Dockerfile')), 'Dockerfile uses Node 22');

// every file the Vercel functions load must NOT be ignored
const needs = new Set();
const walk = (f, seen = new Set()) => {
    if (seen.has(f)) { return; }
    seen.add(f);
    for (const m of read(f).matchAll(/require\('(\.[^']+)'\)/g)) {
        let p = path.normalize(path.join(path.dirname(f), m[1]));
        p = fs.existsSync(path.join(root, p + '.js')) ? p + '.js' : p;
        if (p.endsWith('.js') && fs.existsSync(path.join(root, p))) { needs.add(p.split(path.sep).join('/')); walk(p, seen); }
    }
};
fs.readdirSync(path.join(root, 'api')).filter(f => f.endsWith('.js')).forEach(f => walk('api/' + f));
ok(needs.has('server/lib/scope.js') && needs.has('server/lib/answer-cache.js'), 'the AI function loads scope.js and answer-cache.js');
ok([...needs].every(f => !ignore.some(i => f === i || f.startsWith(i.replace(/\/?$/, '/')))), '.vercelignore does not hide anything the functions need: ' + [...needs].join(', '));
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
