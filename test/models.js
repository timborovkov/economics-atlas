// node test/models.js : runs the same checks the page runs
const EM = require('../site/engine.js'); let bad = 0;
EM.checks.forEach((_, i) => { const r = EM.runCheck(i); if (!r.ok) bad++; console.log(r.ok ? 'pass' : 'FAIL', r.name, '| got', r.got, 'want', r.want, r.ms + 'ms'); });
process.exit(bad ? 1 : 0);
