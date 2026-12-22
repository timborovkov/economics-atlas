/* Economics atlas, behaviour: losses, putting things off, following the crowd */
{
const { $, sliders, plot, canvas2d, rgb, mix, on, person, fmt, pct, still, near, redraws } = EMAPI;
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, dark = () => rgb('--bg')[0] < 100;
const figs = EMAPI.figs = (id, a) => { $(id).innerHTML = a.map(([t, v, s]) => `<div><dt>${t}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`).join(''); };
const seg = EMAPI.seg = (ids, fn) => { const pick = i => { ids.forEach((k, j) => $(k).setAttribute('aria-pressed', String(i === j))); fn(i); }; ids.forEach((k, i) => { $(k).onclick = () => pick(i); }); return pick; };
const loop = EMAPI.loop = (id, fn) => { let last = 0; const go = t => { requestAnimationFrame(go); const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; if (on(id)) fn(dt, t); }; requestAnimationFrame(go); };

/* ----------------------------------------------------------------- Losses */
const LOOKS = [['day', 1], ['month', 21], ['quarter', 63], ['year', 252], ['decade', 2520]], tape = EM.market40(42);
let look = 0, was = 0, fade = 1, pics = [], loGet;
const paint = () => { // one small picture for each way of looking: 40 rows of 252 days
  const up = rgb('--blue'), down = rgb('--red'), bg = rgb('--bg');
  pics = LOOKS.map(([, m]) => { const c = document.createElement('canvas'); c.width = 252; c.height = 40; const g = c.getContext('2d'), I = g.createImageData(252, 40), v = EM.looks(tape, m, 1).v, sd = 0.01 * Math.sqrt(m); for (let i = 0; i < 10080; i++) { const x = v[i / m | 0], k = mix(bg, x < 0 ? down : up, 0.42 + 0.58 * Math.min(1, Math.abs(x) / sd / 1.8)); I.data.set([...k, 255], i * 4); } g.putImageData(I, 0, 0); return c; });
};
function drawLosses(dt) {
  const [g, W, H] = canvas2d($('loGrid')); if (!pics.length) paint(); fade = Math.min(1, fade + (still ? 1 : dt * 1.8)); g.imageSmoothingEnabled = false;
  g.drawImage(pics[was], 0, 0, W, H); g.globalAlpha = fade; g.drawImage(pics[look], 0, 0, W, H); g.globalAlpha = 1;
  const m = LOOKS[look][1]; g.fillStyle = css(rgb('--bg')); if (m > 1) { if (m < 252) for (let k = 1; k < 252 / m; k++) g.fillRect(W * k * m / 252 - 1, 0, 2, H); const step = Math.max(1, m / 252); for (let k = 1; k < 40 / step; k++) g.fillRect(0, H * k * step / 40 - 1, W, 2); }
}
const feel = x => 100 * (x / 100) ** 0.88;
const curve = plot('loCurve', () => { const l = loGet?.().l; return l && { h: 230, left: 16, x: [-100, 100], y: [-105 * l, 110], xl: 'dollars lost or won', fy: () => '', fx: v => (v < 0 ? '−$' : '$') + Math.abs(v), tip: x => `${x < 0 ? 'Losing' : 'Winning'} $${Math.abs(x).toFixed(0)}<br>feels like ${fmt(feel(Math.abs(x)) * (x < 0 ? -l : 1), 0)}`, vline: 0, vc: '--line', lines: [{ name: 'Winning', c: '--blue', w: 4, p: Array.from({ length: 41 }, (_, i) => [i * 2.5, feel(i * 2.5)]) }, { name: 'Losing', c: '--red', w: 4, p: Array.from({ length: 41 }, (_, i) => [-i * 2.5, -l * feel(i * 2.5)]) }] }; });
function sayLosses() {
  const l = loGet().l, [name, m] = LOOKS[look], s = EM.looks(tape, m, l); figs('loFig', [[`Looks that show a loss`, pct(s.bad, 0)], ['How it feels', s.felt > 0 ? 'worth it' : 'painful', `each look, on average: ${s.felt > 0 ? '+' : '−'}${Math.abs(s.felt * 100).toFixed(1)}`]]);
  $('loSay').textContent = look === 0 ? 'Every square is one day of the same 40 years. Nearly half are red. If losses sting twice as much as gains please, this is misery.'
    : look < 3 ? `The same market, checked once a ${name}. ${s.felt > 0 ? 'Now the good stretches outweigh the bad.' : 'Less red, but it still hurts more than it pleases.'}` : look === 3 ? `Checked once a year, about one look in three is bad. ${s.felt > 0 ? 'At last it feels worth holding.' : 'With losses hurting this much, it still feels bad.'}` : 'Checked once a decade, every look is good. Not one price has changed. Only how often you looked.';
}
const setLook = seg(['loD', 'loM', 'loQ', 'loY', 'loT'], i => { was = look; look = i; fade = 0; if (loGet) sayLosses(); });
loGet = sliders('loCtl', [{ id: 'loL', key: 'l', name: 'How much a loss hurts', h: 'Compared with winning the same amount. Most studies find about 2', min: 1, max: 4, step: 0.05, v: 2.25, f: v => fmt(v, 2) + ' times' }], () => { sayLosses(); curve(); }); sayLosses(); curve();
/* Five coin flips that home in on your own number */
let lo = 100, hi = 400, ask = 0; const offer = () => Math.round((lo + hi) / 20) * 10;
const flip = () => { $('loAsk').textContent = ask < 5 ? `Heads you win $${offer()}. Tails you lose $100. One flip, real money. Do you take it?` : `You start saying yes at about $${offer()}, so a loss hurts you roughly ${fmt(offer() / 100)} times as much as a win pleases you. ${offer() > 150 ? 'That is completely normal.' : 'You are calmer about losing than most people.'} The curve is now yours.`; $('loYes').hidden = $('loNo').hidden = ask >= 5; $('loAgain').hidden = ask < 5; if (ask >= 5) { $('loL').value = offer() / 100; $('loL').dispatchEvent(new Event('input', { bubbles: true })); } };
$('loYes').onclick = () => { hi = offer(); ask++; flip(); }; $('loNo').onclick = () => { lo = offer(); ask++; flip(); }; $('loAgain').onclick = () => { lo = 100; hi = 400; ask = 0; flip(); }; flip();
redraws.push(() => { pics = []; }); loop('losses', drawLosses);

/* ----------------------------------------------------------------- Tomorrow */
let staff = new EM.Later('form'), lMode = 0, lRun = true, lPast = {}, acc = 0, laGet; const MODES = ['form', 'later', 'auto'];
const newStaff = () => { staff = new EM.Later(MODES[lMode], laGet().b); lPast[lMode] = [[0, staff.count()]]; lRun = true; sayLater(); laP(); };
const laP = plot('laPath', () => ({ h: 200, x: [0, 24], y: [0, 100], xl: 'months', fy: v => v + '%', ft: v => Math.round(v) + '%', tx: v => 'Month ' + Math.round(v), lines: [['Fill in a form', '--red'], ['Promise for later', '--soft'], ['In unless you opt out', '--blue']].map(([name, c], i) => lPast[i] && { name, c, w: i === lMode ? 3 : 2, p: lPast[i] }).filter(Boolean) }));
function sayLater() {
  const n = staff.count(), stuck = staff.p.filter(q => q.in && !q.wants).length, m = staff.day / 21; figs('laFig', [['Saving', n + ' of 100'], ['Wanted to save', '90 of 100'], ['Month', Math.min(24, Math.floor(m))]]);
  $('laSay').textContent = lMode === 0 ? (m < 1 ? 'Ninety of them want to save. The form is a small nuisance, so many think: tomorrow.' : `${90 - Math.min(90, n)} people who want to save still haven’t. Each one honestly plans to do it tomorrow.`)
    : lMode === 1 ? 'Asked to say yes now and start later, nearly everyone does. Agreeing to a nuisance next month is easy.' : `Same people, same freedom to choose. Now putting things off keeps them in.${stuck ? ` It also keeps in ${stuck} who would rather leave, so a default is never neutral.` : ''}`;
}
const setMode = seg(['laForm', 'laLater', 'laAuto'], i => { lMode = i; if (laGet) newStaff(); });
laGet = sliders('laCtl', [{ id: 'laB', key: 'b', name: 'Patience', h: 'How much next week counts, compared with today', min: 0.6, max: 1, step: 0.05, v: 0.85, f: v => pct(v, 0) }], newStaff); newStaff();
function drawLater(dt) {
  if (lRun && staff.day < 504) { acc += dt * (still ? 100 : 32); let ch = false; while (acc > 1) { acc--; staff.step(); if (staff.day % 7 === 0) { lPast[lMode].push([staff.day / 21, staff.count()]); ch = true; } } if (ch) { sayLater(); laP(); } }
  const [g, W, H] = canvas2d($('laRoom')), cols = W < 560 ? 10 : 20, rows = 100 / cols, cw = W / cols, rh = H / rows, h = Math.min(cw * 0.95, rh * 0.62), blue = rgb('--blue'), red = rgb('--red'), soft = rgb('--soft'), gold = [240, 184, 40];
  staff.p.forEach((q, i) => {
    const x = (i % cols + 0.4) * cw, y = ((i / cols | 0) + 0.86) * rh, coins = Math.min(12, q.saved / 42); q.glow = (q.glow || 0) + ((q.in ? 1 : 0) - (q.glow || 0)) * (still ? 1 : 0.12);
    for (let k = 0; k < coins; k++) { const cy = y - k * rh * 0.052, r = Math.min(cw * 0.17, 9); g.fillStyle = css([186, 132, 14]); g.beginPath(); g.ellipse(x + cw * 0.33, cy, r, r * 0.42, 0, 0, 7); g.fill(); g.fillStyle = css(gold); g.beginPath(); g.ellipse(x + cw * 0.33, cy - rh * 0.02, r, r * 0.42, 0, 0, 7); g.fill(); }
    const c = q.in !== q.wants ? red : q.in ? blue : soft; g.fillStyle = css(c, q.in ? 1 : 0.75); person(g, x, y + 3, h, true);
    if (!q.in && q.wants && (still || (staff.day + i * 7) % 50 < 14)) { g.fillStyle = css(soft, 0.9); g.font = `${Math.max(11, h * 0.3)}px Literata,Georgia,serif`; g.textAlign = 'center'; g.fillText('…', x + h * 0.34, y - h * 0.9); }
  });
}
$('laNew').onclick = newStaff; loop('tomorrow', drawLater);

/* ----------------------------------------------------------------- Herd */
let see = true, night, who = 0, hAt = 0, seedH = 5, worlds = [], heGet, rest = 0; const CROWD = 40;
const manyNights = () => { const r = EM.rng(77), p = heGet().p; worlds = Array.from({ length: 400 }, () => EM.herd(p, see, CROWD, r).map(q => q[2])); };
function newNight(seed = 1 + (Math.random() * 9999 | 0)) { night = EM.herd(heGet().p, see, CROWD, EM.rng(seed)); who = 0; rest = 0; sayHerd(); }
function sayHerd() {
  const p = heGet().p, bad = worlds.filter(w => w.at(-1) < 0).length / 400, tie = worlds.filter(w => w.at(-1) === 0).length / 400, now = night.slice(0, who), good = now.filter(q => q[1] > 0).length, against = now.filter(q => q[0] !== q[1]).length;
  figs('heFig', [['Tonight, in the good one', `${good} of ${who}`], ['Ignored their own tip', against], ['Nights the crowd is wrong', pct(bad, 0), `out of 400${tie > 0.01 ? `, ${pct(tie, 0)} tied` : ''}`]]);
  const lead = who ? now.at(-1)[2] : 0; $('heSay').textContent = !see ? 'Nobody can see where others went, so everyone follows their own tip. Some go wrong, but the crowd as a whole almost never does.'
    : Math.abs(lead) < 2 && !against ? 'So far each person follows their own tip, since the crowd doesn’t say much yet.' : lead > 0 ? 'Two more people in one place is enough. From here everyone follows the crowd, and tonight the crowd is right.' : 'The first few had bad tips. Now everyone copies them, even people whose own tip was right. The full restaurant is the worse one.';
}
const threads = () => { const [g, W, H] = canvas2d($('heMany')); if (!worlds.length) manyNights(); const l = 8, X = i => l + (W - l * 2) * i / CROWD, Y = v => H / 2 - v / CROWD * (H / 2 - 12), blue = rgb('--blue'), red = rgb('--red'); g.lineWidth = 1; worlds.forEach((w, k) => { const e = w.at(-1); g.strokeStyle = css(e < 0 ? red : blue, 0.16); g.beginPath(); g.moveTo(X(0), Y(0)); w.forEach((v, i) => g.lineTo(X(i + 1), Y(v) + (k % 21 - 10) * 0.55)); g.stroke(); }); g.fillStyle = css(rgb('--ink')); g.font = '14px Literata,Georgia,serif'; g.textAlign = 'left'; g.fillText('everyone in the good one', 10, 18); g.fillText('everyone in the bad one', 10, H - 10); };
heGet = sliders('heCtl', [{ id: 'heP', key: 'p', name: 'How good tips are', h: 'Chance that one person’s tip is right', min: 0.55, max: 0.9, step: 0.05, v: 0.7, f: v => pct(v, 0) }], () => { manyNights(); threads(); newNight(); });
manyNights(); const setSee = seg(['heSee', 'heHide'], i => { see = i === 0; manyNights(); threads(); newNight(); }); newNight(seedH); $('heNew').onclick = () => newNight(); redraws.push(threads);
function drawHerd(dt, t) {
  if (who < CROWD) { if (t - hAt > (still ? 90 : 420)) { hAt = t; who++; sayHerd(); } } else if ((rest += dt) > 5 && !still) newNight();
  const [g, W, H] = canvas2d($('heStreet')), nite = dark(), blue = rgb('--blue'), red = rgb('--red'), small = W < 560, h = small ? 24 : 38, wall = H * 0.44, ink = rgb('--ink');
  g.fillStyle = nite ? '#1a2434' : '#f4e2d0'; g.fillRect(0, 0, W, H); g.fillStyle = nite ? '#2b3444' : '#d9cfc6'; g.fillRect(0, wall, W, H - wall);
  const bw = Math.min(W * 0.42, 400), door = [W * 0.25, W * 0.75];
  [[blue, 'The good one'], [red, 'The bad one']].forEach(([c, name], k) => { const x = door[k] - bw / 2; g.fillStyle = css(c.map(v => v * (nite ? 0.6 : 0.92))); g.fillRect(x, wall - H * 0.34, bw, H * 0.34); g.fillStyle = nite ? '#ffd98a' : '#fff6de'; for (const u of [0.07, 0.68]) g.fillRect(x + bw * u, wall - H * 0.2, bw * 0.25, H * 0.13); g.fillStyle = nite ? '#ffe9ba' : '#fffaf0'; g.fillRect(x + bw * 0.42, wall - H * 0.22, bw * 0.16, H * 0.22);
    for (let s = 0; s < 10; s++) { g.fillStyle = s % 2 ? '#fff' : css(c); g.beginPath(); g.moveTo(x + bw * s / 10, wall - H * 0.27); g.lineTo(x + bw * (s + 1) / 10, wall - H * 0.27); g.lineTo(x + bw * (s + 1) / 10, wall - H * 0.225); g.arc(x + bw * (s + 0.5) / 10, wall - H * 0.225, bw / 20, 0, Math.PI); g.fill(); } g.fillStyle = '#fff'; g.font = `600 ${small ? 14 : 19}px Literata,Georgia,serif`; g.textAlign = 'center'; g.fillText(name, door[k], wall - H * 0.29); });
  const seat = [0, 0], per = small ? 5 : 10, gap = bw / per, at = night.slice(0, who).map(q => { const k = q[1] > 0 ? 0 : 1, s = seat[k]++; return [door[k] - bw / 2 + gap * (s % per + 0.5), wall + h * 1.15 + (s / per | 0) * h * (small ? 0.62 : 0.86), k]; });
  at.forEach(([x, y, k], i) => { const u = i === who - 1 && !still ? Math.min(1, (t - hAt) / 360) : 1, e = 1 - (1 - u) ** 2, sx = W / 2 + (x - W / 2) * e, sy = H * 0.97 + (y - H * 0.97) * e, tip = night[i][0] > 0 ? blue : red; g.fillStyle = css(ink, 0.82); person(g, sx, sy, h * 0.86, true); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx + h * 0.24, sy - h * 0.92, h * 0.19, 0, 7); g.fill(); g.fillStyle = css(tip); g.beginPath(); g.arc(sx + h * 0.24, sy - h * 0.92, h * 0.135, 0, 7); g.fill(); });
}
loop('herd', drawHerd); sayHerd();
Object.assign(EMAPI, { losses: () => { setLook(0); }, tomorrow: () => setMode(0), herd: () => { setSee(0); newNight(16); } });
}
