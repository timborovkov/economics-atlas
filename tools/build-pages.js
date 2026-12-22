// node tools/build-pages.js : writes a plain page for every lesson, course and place, plus sitemap.xml, robots.txt and llms.txt.
// node tools/build-pages.js --check : fails if what is in site/ is out of date.
const fs = require('fs'), path = require('path'), katex = require('katex');
const SITE = path.join(__dirname, '../site'), URL_ = 'https://economics-atlas.timb.dev/', CHECK = process.argv.includes('--check');
const read = f => fs.readFileSync(path.join(SITE, f), 'utf8'), app = read('index.html');
const COURSE = globalThis.COURSE = require('../site/course.js'); require('../site/art.js'); const ART = globalThis.ART, MAP = require('../site/map.js');
for (const f of fs.readdirSync(SITE).filter(f => /^(c|art)-.*\.js$/.test(f))) require('../site/' + f);
/* the same order as the site loads them, so that courses run from first lesson to last */
const order = read('atlas.js').match(/const LATE = '([^']+)'/)[1].split(' '), late = fs.readdirSync(SITE).filter(f => /^c-.*\.js$/.test(f)).map(f => f.slice(0, -3)); for (const f of late) if (!order.includes(f)) throw Error(f + '.js is missing from LATE in atlas.js');
const file = {}; for (const f of order.filter(f => f.startsWith('c-'))) for (const m of read(f + '.js').matchAll(/\bid: '([a-z]{2}-[a-z0-9]+)'/g)) file[m[1]] ??= Object.keys(file).length;
const all = [...COURSE.all].sort((a, b) => file[a.id] - file[b.id]), T = COURSE.TRACKS;

/* ---- text */
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/\\\((.+?)\\\)/gs, (_, t) => t.replace(/\\(?:text|mathrm)\{([^}]*)\}/g, '$1').replace(/\\[a-zA-Z]+/g, m => ({ '\\sigma': 'σ', '\\alpha': 'α', '\\beta': 'β', '\\pi': 'π', '\\lambda': 'λ', '\\rho': 'ρ', '\\delta': 'δ', '\\theta': 'θ', '\\mu': 'μ' }[m] || '')).replace(/[{}\\]/g, '')).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const esc = s => String(s).replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tex = (t, big) => katex.renderToString(t, { output: 'mathml', displayMode: !!big, throwOnError: true, strict: 'ignore' });
const rich = s => String(s).replace(/\\\((.+?)\\\)/gs, (_, t) => tex(t));
const slug = s => plain(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const brief = (s, n = 158) => { s = plain(s); if (s.length <= n) return s; const cut = s.slice(0, n + 1), stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? ')); return stop > 80 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '') + '…'; };

/* ---- places, read from the page itself */
const LESSONS = eval('({' + read('lessons.js').split('const LESSONS = {')[1].split('\n};')[0] + '})');
const place = id => { const s = app.match(new RegExp(`<section[^>]*id="${id}">[\\s\\S]*?</section>`))[0], pick = r => s.match(r)?.[1]; return { id, name: MAP.PLATES[id][1], field: MAP.PLATES[id][0], title: pick(/<h2>([\s\S]*?)<\/h2>/), lead: pick(/<p class="lead">([\s\S]*?)<\/p>/), life: pick(/<h3>In real life<\/h3>([\s\S]*?)<\/div>/), words: [...(pick(/<dl>([\s\S]*?)<\/dl>/) || '').matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g)].map(m => [m[1], m[2]]), ask: LESSONS[id] }; };
const places = MAP.ids.map(place), used = new Set(['words']);
const at = o => { let s = slug(o.title); if (used.has(s)) s += '-' + slug(o.name); if (used.has(s)) throw Error('two pages called ' + s); used.add(s); return 'learn/' + s + '/'; };
const courses = Object.entries(T).map(([id, [name, colour, about]]) => ({ id, title: name, name, colour, about, lessons: all.filter(l => l.track === id) }));
if (JSON.stringify(MAP.COURSES) !== JSON.stringify(courses.map(c => [c.id, c.name, c.colour]))) throw Error('COURSES in map.js no longer matches TRACKS in course.js');
for (const f of ['map.js', 'index.html']) for (const m of read(f).matchAll(/(\d+) lessons/g)) if (+m[1] !== all.length) throw Error(`${f} says ${m[0]}, there are ${all.length}`);
const P = {}; for (const o of [...courses, ...places, ...all]) P[o.id] = at(o); const courseOf = l => courses.find(c => c.id === l.track);

/* ---- page */
const me = { '@type': 'Person', name: 'Tim Borovkov', url: 'https://timb.dev' }, ATLAS = { '@type': 'WebSite', name: 'Economics atlas', url: URL_ };
const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: plain(n), item: URL_ + u })) });
const json = g => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c')}</script>`;
const page = ({ url, title, desc, colour = '#fff', trail, body, data, h1, lead, art, go }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(plain(title))} | Economics atlas</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${URL_ + url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article"><meta property="og:site_name" content="Economics atlas"><meta property="og:title" content="${esc(plain(title))}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${URL_ + url}"><meta property="og:image" content="${URL_}og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600&display=swap">
<link rel="stylesheet" href="/art.css"><link rel="stylesheet" href="/learn/page.css">
${json([...data, crumbs(trail)])}
</head>
<body style="--f:${colour}">
<header><div class="wrap"><nav aria-label="Where you are">${trail.slice(0, -1).map(([n, u]) => `<a href="/${u}">${esc(plain(n))}</a>`).join('<span aria-hidden="true">/</span>')}</nav><div class="top"><div><h1>${rich(h1)}</h1><p class="lead">${rich(lead)}</p>${go ? `<a class="go" href="/#${go[0]}">${go[1]}</a>` : ''}</div>${art || ''}</div></div></header>
<main class="wrap">
${body}
</main>
<footer class="wrap"><p><a href="/">Economics atlas</a>, a free visual guide to economics by <a href="https://timb.dev">Tim Borovkov</a>. <a href="/learn/">All lessons</a>. <a href="/learn/words/">Every word, A to Z</a>. <a href="https://github.com/timborovkov/economics-atlas">Source on GitHub</a>.</p><p>This site uses Google Analytics cookies to count visits. Advertising features are off.</p></footer>
<script src="/analytics.js"></script>
</body>
</html>
`;
const dl = w => `<dl>${w.map(([a, b]) => `<div><dt>${rich(a)}</dt><dd>${rich(b)}</dd></div>`).join('')}</dl>`, li = (o, note) => `<li><a href="/${P[o.id]}">${rich(o.title)}</a><span>${rich(note)}</span></li>`, list = a => `<ul class="links">${a.join('')}</ul>`;
const out = {}, home = ['Economics atlas', ''], hub = ['All lessons', 'learn/'];
const learning = (o, url, desc, x) => ({ '@type': 'LearningResource', name: plain(o.title), description: desc, url: URL_ + url, inLanguage: 'en', isAccessibleForFree: true, license: 'https://opensource.org/license/mit', author: me, ...x });

for (const l of all) {
  const c = courseOf(l), url = P[l.id], i = c.lessons.indexOf(l), S = l.sim, p = S.fix ? S.fix({ ...S.start }) : S.start, W = 680, H = 420, desc = brief(l.lead);
  const graphs = S.graphs.map(g => `<figure>${[[W, H, 'big'], [350, 300, 'small']].map(([w, h, c]) => `<svg class="${c}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(plain(typeof g.alt === 'function' ? g.alt(p) : g.alt || g.title || l.title))}">${COURSE.draw(g, p, w, h).svg}</svg>`).join('')}${g.title ? `<figcaption>${rich(typeof g.title === 'function' ? g.title(p) : g.title)}</figcaption>` : ''}</figure>`).join('');
  const near = [c.lessons[i - 1], c.lessons[i + 1]].filter(Boolean), see = (l.see || []).map(id => places.find(q => q.id === id)).filter(Boolean);
  out[url + 'index.html'] = page({ url, title: `${plain(l.title)}${plain(l.title).length + plain(l.name).length < 58 ? ': ' + (/[?!]$/.test(plain(l.title)) ? plain(l.name) : plain(l.name).toLowerCase()) : ''}`.replace(/([?!]):/, '$1'), desc, colour: c.colour, trail: [home, hub, [c.name, P[c.id]], [l.name, url]], h1: l.title, lead: l.lead, art: ART.svg(l.id), go: [l.id, 'Open the live graph and problems'],
    data: [learning(l, url, desc, { learningResourceType: 'Lesson', educationalLevel: 'Undergraduate', teaches: l.words.map(w => plain(w[0])), isPartOf: { '@type': 'Course', name: c.name, url: URL_ + P[c.id], description: c.about, provider: me } })],
    body: `<section class="see"><div class="graphs">${graphs}</div><p class="say">${rich(S.say(p))}</p></section>
<section><h2>${rich(l.argTitle || 'Step by step')}</h2><ol class="steps">${l.argument.map(a => `<li><p>${rich(a.t)}</p>${a.tex ? `<div class="eq">${tex(a.tex, 1)}</div>` : ''}</li>`).join('')}</ol></section>
<section><h2>A worked example</h2><p>${rich(l.example.q)}</p><ol>${l.example.steps.map(s => `<li>${rich(s)}</li>`).join('')}</ol></section>
<section><h2>The words</h2>${dl(l.words)}</section>
<section><h2>Where this breaks down</h2><ul>${l.limits.map(s => `<li>${rich(s)}</li>`).join('')}</ul></section>
<section><h2>Keep going</h2><p>The <a href="/#${l.id}">live version</a> lets you drag the graph, and has ${l.practice.length} practice problems with new numbers every time.</p>${list([...near.map(o => li(o, o.blurb)), ...see.map(o => li(o, 'A simulation on the map: ' + o.name))])}</section>` });
}
for (const c of courses) {
  const url = P[c.id], desc = brief(`${c.about} ${c.lessons.length} free lessons with live graphs, worked examples, practice problems and an exam.`);
  out[url + 'index.html'] = page({ url, title: `${c.name}: ${c.lessons.length} free visual lessons`, desc, colour: c.colour, trail: [home, hub, [c.name, url]], h1: c.name, lead: c.about, art: ART.svg(c.lessons[0].id), go: [c.lessons[0].id, 'Start the first lesson'],
    data: [{ '@type': 'Course', name: c.name, description: desc, url: URL_ + url, provider: me, inLanguage: 'en', isAccessibleForFree: true, hasPart: c.lessons.map(l => ({ '@type': 'LearningResource', name: plain(l.title), url: URL_ + P[l.id] })) }],
    body: `<section><h2>${c.lessons.length} lessons</h2><ol class="links">${c.lessons.map(l => li(l, l.lead)).join('')}</ol></section><section><h2>Test yourself</h2><p>Finished? Take the <a href="/#exam-${c.id}">practice exam</a>: ten questions from the whole course, different every time.</p></section>` });
}
for (const o of places) {
  const url = P[o.id], [field, colour] = MAP.FIELDS[o.field], desc = brief(o.lead), A = o.ask, deep = all.filter(l => l.see?.includes(o.id)).slice(0, 6);
  out[url + 'index.html'] = page({ url, title: o.title, desc, colour, trail: [home, hub, [o.name, url]], h1: o.title, lead: o.lead, art: ART.svg('at-' + o.id), go: [o.id, 'Run the simulation'],
    data: [learning(o, url, desc, { learningResourceType: 'Simulation', educationalLevel: 'Beginner', teaches: o.words.map(w => plain(w[0])), isPartOf: ATLAS })],
    body: `${A ? `<section><h2>Guess first</h2><p>${A.q}</p><ul>${A.a.map(x => `<li>${x}</li>`).join('')}</ul><details><summary>What happens</summary><p><b>${A.a[A.right]}.</b> ${A.why}</p></details></section>` : ''}
${o.life ? `<section><h2>In real life</h2>${o.life}</section>` : ''}${o.words.length ? `<section><h2>The words</h2>${dl(o.words)}</section>` : ''}
<section><h2>Keep going</h2>${list([...MAP.LINKS.filter(k => k.includes(o.id)).map(k => li(places.find(q => q.id === (k[0] === o.id ? k[1] : k[0])), k[2])), ...deep.map(l => li(l, l.blurb))])}</section>` });
}
{ /* every word */
  const by = {}; for (const l of all) for (const [a, b] of l.words) (by[a.toLowerCase()] ||= { a, d: [] }).d.push([b, l]); const W = Object.values(by).sort((x, y) => x.a.localeCompare(y.a, 'en', { sensitivity: 'base' })), url = 'learn/words/', desc = `${W.length} economics terms explained in plain words, from A to Z. Each one links to a free lesson that puts it to work.`;
  const ini = w => { const m = w.a.normalize('NFD').match(/[A-Za-z]/); return m ? m[0].toUpperCase() : '#'; }, G = {}; W.forEach(w => (G[ini(w)] ||= []).push(w));
  out[url + 'index.html'] = page({ url, title: `Economics dictionary: ${W.length} terms in plain words`, desc, colour: '#ffd76e', trail: [home, hub, ['Every word', url]], h1: 'Every word, A to Z', lead: `${W.length} terms in plain words. Each one links to the lesson that puts it to work.`, art: ART.svg('x-words'), go: ['words', 'Search the list or take the quiz'],
    data: [{ '@type': 'DefinedTermSet', name: 'Economics atlas: every word', url: URL_ + url, inLanguage: 'en', hasDefinedTerm: W.map(w => ({ '@type': 'DefinedTerm', name: plain(w.a), description: plain(w.d[0][0]) })) }],
    body: `<nav class="abc" aria-label="Letters">${Object.keys(G).sort().map(k => `<a href="#w-${k}">${k}</a>`).join('')}</nav>` + Object.keys(G).sort().map(k => `<section id="w-${k}"><h2>${k}</h2><dl>${G[k].map(w => `<div><dt>${rich(w.a)}</dt>${w.d.map(([b, l]) => `<dd>${rich(b)} <a href="/${P[l.id]}">${l.name}</a></dd>`).join('')}</div>`).join('')}</dl></section>`).join('\n') });
}
{
  const url = 'learn/', desc = `Every page of the Economics atlas: ${all.length} free lessons in ${courses.length} courses, ${places.length} simulations and a dictionary of economics terms.`;
  out[url + 'index.html'] = page({ url, title: `All ${all.length} free economics lessons`, desc, colour: '#ffd76e', trail: [home, hub], h1: 'All lessons', lead: `${all.length} lessons in ${courses.length} courses, and ${places.length} simulations that need no economics at all. All free.`, art: ART.svg('at-recap'), go: ['home', 'Start on the map'], data: [{ '@type': 'CollectionPage', name: 'All lessons', url: URL_ + url, description: desc, isPartOf: ATLAS }],
    body: `<section><h2>Start here: ${places.length} simulations</h2>${Object.entries(MAP.FIELDS).map(([k, [n]]) => `<h3>${n}</h3>${list(places.filter(o => o.field === k).map(o => li(o, o.name)))}`).join('')}</section>` + courses.map(c => `<section><h2><a href="/${P[c.id]}">${c.name}</a></h2><p>${c.about}</p>${list(c.lessons.map(l => li(l, l.blurb)))}</section>`).join('\n') });
}
/* ---- for crawlers and assistants */
out['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${URL_}sitemap.xml\n`;
out['llms.txt'] = `# Economics atlas\n\n> A free visual guide to economics: ${places.length} live simulations on a drawn map for beginners, and ${all.length} undergraduate-level lessons in ${courses.length} courses with graphs, derivations, worked examples, practice problems and exams. Made by Tim Borovkov (https://timb.dev). Open source under MIT: https://github.com/timborovkov/economics-atlas\n\nEach link below is a plain HTML page with the full text of the lesson. The interactive version is linked from its top.\n\n- [All lessons](${URL_}learn/)\n- [Dictionary of economics terms](${URL_}learn/words/)\n\n## Simulations for beginners\n\n${places.map(o => `- [${plain(o.title)}](${URL_ + P[o.id]}): ${brief(o.lead, 200)}`).join('\n')}\n\n${courses.map(c => `## ${c.name}\n\n${c.about} [Course page](${URL_ + P[c.id]})\n\n${c.lessons.map(l => `- [${plain(l.title)}](${URL_ + P[l.id]}): ${plain(l.blurb)}`).join('\n')}`).join('\n\n')}\n`;
/* a page keeps its date until its words change */
const old = fs.existsSync(path.join(SITE, 'sitemap.xml')) ? Object.fromEntries([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)/g)].map(m => [m[1], m[2]])) : {}, today = new Date().toISOString().slice(0, 10), same = f => fs.existsSync(path.join(SITE, f)) && read(f) === out[f];
const urls = Object.keys(out).filter(f => f.endsWith('index.html')).sort(), date = f => { const u = URL_ + f.replace('index.html', ''); return old[u] && same(f) ? old[u] : today; };
out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${URL_}</loc><lastmod>${urls.map(date).sort().at(-1)}</lastmod></url>\n${urls.map(f => `<url><loc>${URL_ + f.replace('index.html', '')}</loc><lastmod>${date(f)}</lastmod></url>`).join('\n')}\n</urlset>\n`;

const have = fs.existsSync(path.join(SITE, 'learn')) ? fs.readdirSync(path.join(SITE, 'learn')).filter(d => fs.existsSync(path.join(SITE, 'learn', d, 'index.html'))).map(d => `learn/${d}/index.html`) : [], gone = have.filter(f => !out[f]), stale = Object.keys(out).filter(f => !same(f));
if (CHECK) { if (stale.length || gone.length) { console.log('out of date, run npm run build:', [...stale, ...gone].slice(0, 8).join(', ')); process.exit(1); } console.log(`pages up to date: ${urls.length}`); }
else { for (const f of gone) fs.rmSync(path.join(SITE, path.dirname(f)), { recursive: true }); for (const f of stale) { fs.mkdirSync(path.dirname(path.join(SITE, f)), { recursive: true }); fs.writeFileSync(path.join(SITE, f), out[f]); } console.log(`${urls.length} pages, ${stale.length} files written, ${gone.length} removed`); }
