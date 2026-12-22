// node test/all.js : the simulation checks, then every lesson file, several at once
const { execFile } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const files = fs.readdirSync(path.join(__dirname, '../site')).filter(f => /^c-.*\.js$/.test(f));
const jobs = [['models.js'], ['../tools/build-pages.js', '--check'], ...files.map(f => ['lessons.js', f])]; let bad = 0;
const run = async () => { for (let j; (j = jobs.shift());) await new Promise(done => execFile(process.execPath, [path.join(__dirname, j[0]), ...j.slice(1)], (e, out, err) => { if (e) bad++; console.log(e ? 'FAIL' : 'ok  ', j[1] || j[0], e || j[1] ? '\n     ' + (out + err).trim().replace(/\n/g, '\n     ') : ''); done(); })); };
Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, run)).then(() => { console.log(bad ? bad + ' files with problems' : 'all good'); process.exit(bad ? 1 : 0); });
