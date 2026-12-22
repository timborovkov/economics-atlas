/* Economics atlas, complexity: a dividing city, avalanches, and the yard sale */
{
const { $, sliders, plot, canvas2d, rgb, mix, on, fmt, pct, still, near, redraws, figs, seg, loop, set } = EMAPI;
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, usd = v => '$' + Math.round(v).toLocaleString('en');

/* ----------------------------------------------------------------- Neighbours */
let town, scGet, scRun = false, scAt = 0, scHist = [];
const scNew = go => { const wide = $('scTown').clientWidth > 560 || !$('scTown').clientWidth; town = new EM.City(wide ? 64 : 36, wide ? 34 : 40, 0.1, 1 + (Math.random() * 999 | 0)); scHist = [[0, town.stats(0).alike]]; scRun = go; scSay(); scP(); };
function scSay() { const w = scGet().w, s = town.stats(w); figs('scFig', [['Neighbours alike', pct(s.alike, 0)], ['Unhappy', pct(s.sad, 0)], ['Round', town.t]]); $('scPlay').textContent = scRun ? 'Pause' : 'Let people move';
  $('scSay').textContent = !town.t ? `Two groups, shuffled together. Each person is content as long as ${pct(w, 0)} of their neighbours are like them. Press “Let people move”.` : s.sad < 0.005 ? `Everyone is content and nobody moves. They asked for ${pct(w, 0)}, and the city gave them ${pct(s.alike, 0)}. Nobody wanted it this divided.` : w > 0.75 ? 'People this picky struggle to settle at all.' : 'Each move makes the old street a little less mixed, which unsettles someone else.'; }
const scP = plot('scPath', () => scHist.length > 1 && ({ h: 180, x: [0, Math.max(12, scHist.at(-1)[0])], y: [0, 1], xl: 'rounds of moving', fy: v => pct(v, 0), tx: v => 'Round ' + v, lines: [{ name: 'Neighbours alike', c: '--blue', w: 3, p: scHist }, { name: 'What people asked for', c: '--red', dash: 1, p: [[0, scGet().w], [Math.max(12, scHist.at(-1)[0]), scGet().w]] }] }));
scGet = sliders('scCtl', [{ id: 'scW', key: 'w', name: 'Neighbours who must be like me', h: 'Below this, people move', min: 0, max: 0.8, step: 0.05, v: 0.35, f: v => pct(v, 0) }], () => { scRun = scRun || town.t > 0; scSay(); scP(); }); scNew(false);
$('scNew').onclick = () => scNew(false); $('scPlay').onclick = () => { scRun = !scRun; scSay(); };
function drawTown(dt, t) {
  if (scRun && t - scAt > (still ? 500 : 260)) { scAt = t; const w = scGet().w; town.step(w); scHist.push([town.t, town.stats(w).alike]); if (!town.moved || town.t > 150) scRun = false; scSay(); scP(); }
  const [g, W, H] = canvas2d($('scTown')), { w, h } = town, want = scGet().w, c = Math.min(W / w, H / h), ox = (W - c * w) / 2, oy = (H - c * h) / 2, tone = [0, rgb('--blue'), rgb('--red')], bg = rgb('--wash'); g.fillStyle = css(bg); g.fillRect(0, 0, W, H);
  for (let i = 0; i < w * h; i++) { const v = town.g[i]; if (!v) continue; const x = ox + (i % w) * c, y = oy + (i / w | 0) * c, sad = town.like(i) < want - 1e-9, k = tone[v], p = c * 0.1; g.fillStyle = css(sad ? mix(k, bg, 0.55) : k); g.beginPath(); g.moveTo(x + p, y + c * 0.45); g.lineTo(x + c / 2, y + p * 0.6); g.lineTo(x + c - p, y + c * 0.45); g.lineTo(x + c - p, y + c - p * 0.6); g.lineTo(x + p, y + c - p * 0.6); g.fill(); if (c > 9) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + c * 0.4, y + c * 0.58, c * 0.2, c * 0.22); } }
}
loop('neighbours', drawTown);

/* ----------------------------------------------------------------- Avalanches */
let heap = null, saRun = true, centre = false, sizes = [], flash, pic, biggest = 0, saFast = false, grains = 0;
const saNew = () => { heap = new EM.Pile(99, 1 + (Math.random() * 99 | 0)); if (!centre) heap.warm(2500); flash = new Float32Array(9801); pic = document.createElement('canvas'); pic.width = pic.height = 99; sizes = []; biggest = grains = 0; saSay(); saP(); };
function saSay() { const n = sizes.length, none = sizes.filter(v => !v).length; figs('saFig', [['Orders placed', grains.toLocaleString('en')], ['Set off nothing', n ? pct(none / n, 0) : '…'], ['Biggest avalanche', biggest.toLocaleString('en'), 'steps']]);
  $('saSay').textContent = centre ? 'Every order lands on the same firm in the middle. Nobody drew this pattern. It is what the rule “when full, pass one to each neighbour” makes.' : !biggest ? 'Each square is a firm. Darker ones have room for more orders, and the palest are one order from the limit.' : biggest > 3000 ? 'Most orders change nothing, and now and then one sets off an avalanche across the whole map. That order was no bigger than any other.' : 'Most orders do nothing at all. Some set off a small ripple. Wait for a big one.'; }
const saP = plot('saDist', () => { if (sizes.length < 60) return null; const b = []; for (let k = 0; k < 15; k++) { const lo = 2 ** k, n = sizes.filter(v => v >= lo && v < lo * 2).length; if (n) b.push([k * Math.log10(2), Math.log10(n / sizes.length)]); } return b.length > 1 && { h: 200, left: 82, x: [0, 4.3], y: [-4, 0], xl: 'size of avalanche, in steps', fx: v => v % 1 ? '' : (10 ** v).toLocaleString('en'), fy: v => v % 1 ? '' : v ? '1 in ' + (10 ** -v).toLocaleString('en') : 'always', ft: v => '1 in ' + Math.round(10 ** -v).toLocaleString('en'), tx: v => 'About ' + Math.round(10 ** v).toLocaleString('en') + ' steps', lines: [{ name: 'How often', c: '--red', w: 3, p: b }] }; });
near('cascade', () => { if (!heap) saNew(); });
const setHow = seg(['saAny', 'saMid'], i => { centre = i === 1; if (heap) saNew(); }); $('saNew').onclick = saNew; $('saPlay').onclick = () => { saRun = !saRun; $('saPlay').textContent = saRun ? 'Pause' : 'Play'; }; $('saFast').onclick = () => { saFast = !saFast; $('saFast').setAttribute('aria-pressed', String(saFast)); };
let saAcc = 0; const note = () => { sizes.push(heap.size); if (sizes.length > 60000) sizes.splice(0, 20000); biggest = Math.max(biggest, heap.size); };
function drawSand(dt) {
  if (!heap) return; if (saRun) {
    if (centre) { const T = performance.now(); const k = saFast ? 240 : 60; if (grains < 26000) { heap.drop(49 * 99 + 49, k); grains += k; while (heap.hot.length && performance.now() - T < 24) heap.wave(); biggest = Math.max(biggest, heap.size); } else heap.settle(); }
    else if (saFast) { const T = performance.now(); while (performance.now() - T < 10) { heap.settle(); if (grains) note(); heap.drop(Math.random() * 9801 | 0); grains++; } heap.settle(); heap.hit.forEach((v, i) => { if (v) flash[i] = 1; }); note(); }
    else for (let k = 0; k < 3; k++) { if (heap.hot.length) { for (const i of heap.wave()) flash[i] = 1; if (!heap.hot.length) note(); } else { if (grains && !heap.size) note(); heap.drop(Math.random() * 9801 | 0); grains++; } }
  }
  if ((saAcc += dt) > 0.3) { saAcc = 0; saSay(); saP(); }
  const q = pic.getContext('2d'), I = q.createImageData(99, 99), S = centre ? [[8, 34, 62], [28, 104, 164], [246, 200, 84], [255, 246, 220]] : [[8, 34, 62], [18, 74, 124], [62, 138, 196], [188, 220, 240]], hot = [255, 76, 60];
  for (let i = 0; i < 9801; i++) { let c = S[Math.min(3, heap.z[i])]; if (flash[i] > 0.02) { if (!centre) c = mix(c, hot, flash[i]); flash[i] *= 0.9; } I.data.set([c[0], c[1], c[2], 255], i * 4); } q.putImageData(I, 0, 0); const [g, W, H] = canvas2d($('saGrid')); g.imageSmoothingEnabled = false; g.drawImage(pic, 0, 0, W, H);
}
$('saGrid').onclick = e => { if (centre || !heap || heap.hot.length) return; const b = e.currentTarget.getBoundingClientRect(); heap.drop(Math.min(98, (e.clientY - b.top) / b.height * 99 | 0) * 99 + Math.min(98, (e.clientX - b.left) / b.width * 99 | 0)); grains++; };
loop('cascade', drawSand);

/* ----------------------------------------------------------------- Yard sale */
let yard, yaGet, yaRun = true, yaHist = [], dots = [], yaTick = 0; const N = 200;
const yaNew = () => { yard = new EM.Yard(N, 1 + (Math.random() * 999 | 0)); yaHist = [[0, 0.1]]; dots = []; yaRun = true; $('yaPlay').textContent = 'Pause'; yaSay(); yaP(); };
function yaSay() { const s = yard.stats(), tax = yaGet().tax; figs('yaFig', [['Trades each', yard.t.toLocaleString('en')], ['Richest person owns', pct(s.top, 0)], ['Top 20 people own', pct(s.ten, 0)], ['Poorer half owns', pct(s.poor, s.poor < 0.01 ? 1 : 0)]]);
  $('yaSay').textContent = yard.t < 30 ? 'Two hundred people with $100 each. Every trade is a fair coin flip, and nobody is better at it than anyone else.' : tax ? (s.ten < 0.5 ? 'With a small share handed back each round, there are still rich and poor, but nobody takes it all and places keep changing.' : 'The tax slows it down, but not by much. Try a little more.') : s.ten > 0.9 ? `Twenty people own ${pct(s.ten, 0)} of everything. They weren’t smarter. Being ahead is itself an advantage, since a rich person can lose many flips and stay in the game.` : 'A few lucky early wins are starting to matter. The rich can shrug off a loss that ruins someone poor.'; }
const yaP = plot('yaPath', () => yaHist.length > 1 && ({ h: 180, x: [0, Math.max(400, yaHist.at(-1)[0])], y: [0, 1], xl: 'trades each', fy: v => pct(v, 0), ft: v => pct(v, 0), tx: v => 'After ' + Math.round(v), lines: [{ name: 'Owned by the top 20 people', c: '--red', w: 3, p: yaHist }] }));
yaGet = sliders('yaCtl', [{ id: 'yaT', key: 'tax', name: 'Handed back each round', h: 'A slice of wealth, shared out equally', min: 0, max: 0.01, step: 0.0005, v: 0, f: v => v ? pct(v, 2) : 'nothing' }, { id: 'yaS', key: 'stake', name: 'Size of each trade', h: 'As a share of what the poorer one owns', min: 0.05, max: 0.4, step: 0.05, v: 0.2, f: v => pct(v, 0) }], yaSayP); yaNew();
function yaSayP() { if (yard) yaSay(); } $('yaNew').onclick = yaNew; $('yaPlay').onclick = () => { yaRun = !yaRun; $('yaPlay').textContent = yaRun ? 'Pause' : 'Play'; };
function drawYard(dt) {
  const [g, W, H] = canvas2d($('yaBub')), unit = Math.sqrt(W * H * 0.5 / (N * Math.PI)) , blue = rgb('--blue'), red = rgb('--red'), bg = rgb('--bg');
  if (!dots.length) for (let i = 0; i < N; i++) { const a = i * 2.399963, d = Math.sqrt(i / N) * 0.45; dots.push({ x: W / 2 + Math.cos(a) * d * W, y: H / 2 + Math.sin(a) * d * H, r: unit }); }
  if (yaRun && yard.t < 20000) { const p = yaGet(), k = yard.t < 200 ? 1 : 4; for (let i = 0; i < k; i++) yard.round(p.stake, p.tax); if (++yaTick % 12 === 0) { yaHist.push([yard.t, yard.stats().ten]); if (yaHist.length > 500) yaHist = yaHist.filter((_, i) => i % 2 === 0); yaSay(); yaP(); } }
  const top = [...yard.w].sort((a, b) => b - a)[19]; dots.forEach((d, i) => { const R = Math.max(1.2, unit * Math.sqrt(yard.w[i] / 100)); d.r += (R - d.r) * 0.2; d.x += (W / 2 - d.x) * 0.006; d.y += (H / 2 - d.y) * 0.012; });
  for (let pass = 0; pass < 4; pass++) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = dots[i], b = dots[j], x = b.x - a.x, y = b.y - a.y, need = a.r + b.r + 1, q = x * x + y * y; if (q < need * need) { const l = Math.sqrt(q) || 0.01, push = (need - l) / l * 0.5, m = a.r * a.r, n = b.r * b.r, u = n / (m + n) * 2, v = m / (m + n) * 2; a.x -= x * push * u; a.y -= y * push * u; b.x += x * push * v; b.y += y * push * v; } }
  dots.forEach((d, i) => { d.x = Math.max(d.r, Math.min(W - d.r, d.x)); d.y = Math.max(d.r, Math.min(H - d.r, d.y)); const rich = yard.w[i] >= top; const c = rich ? red : blue, s = g.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.35, d.r * 0.1, d.x, d.y, d.r); s.addColorStop(0, css(mix(c, [255, 255, 255], 0.35))); s.addColorStop(1, css(c)); g.fillStyle = s; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); if (d.r > 26) { g.fillStyle = '#fff'; g.font = `600 ${Math.min(24, d.r * 0.42)}px Literata,Georgia,serif`; g.textAlign = 'center'; g.fillText(usd(yard.w[i]), d.x, d.y + d.r * 0.14); } });
}
redraws.push(() => { dots = []; }); loop('yard', drawYard);
Object.assign(EMAPI, { neighbours: () => { set('scW', 0.35); scNew(true); }, cascade: () => { setHow(0); }, yard: () => { set('yaT', 0); set('yaS', 0.2); yaNew(); } });
}
