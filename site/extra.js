/* Economy machine, lessons 11 and 12: sellers on a beach, and two towns growing for a century. */
{
const { $, sliders, plot, canvas2d, rgb, on, person, fmt, pct, still } = EMAPI;
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, dark = () => rgb('--bg')[0] < 100;
const figs = (id, a) => { $(id).innerHTML = a.map(([t, v, s]) => `<div><dt>${t}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`).join(''); };

/* ----------------------------------------------------------------- Beach */
const beach = new EM.Beach(2), NAMES = ['Blue', 'Red', 'Green', 'Brown'], tone = () => dark() ? [rgb('--blue'), rgb('--red'), [94, 178, 120], [206, 156, 100]] : [rgb('--blue'), rgb('--red'), [36, 122, 72], [146, 90, 36]];
let run = false, at = 0, fair = false, held = -1, rivals = 2, shown = beach.x.slice(), hist = [];
const r = EM.rng(8), crowd = Array.from({ length: 100 }, () => ({ y: r(), c: 0 }));
const drawN = plot('nPath', () => hist.length > 1 && ({ h: 170, x: [0, Math.max(60, hist.length - 1)], y: [0, 40], xl: 'moves', fy: v => v + ' m', ft: v => fmt(v) + ' m', tx: v => 'Move ' + v, lines: [{ name: 'Average walk', c: '--blue', p: hist.map((h, i) => [i, h]) }] }));
function saySells() {
  const s = EM.Beach.split(beach.x), even = beach.x.every((v, i) => Math.abs([...beach.x].sort((a, b) => a - b)[i] - 100 * (i + 0.5) / rivals) < 1);
  figs('nFig', [...beach.x.map((_, i) => [NAMES[i] + ' sells to', s.who.filter(w => w === i).length]), ['Average walk', fmt(s.walk) + ' m']]);
  $('nSay').textContent = fair ? 'The town gives everyone a fixed spot. The walk is as short as it can be, and each seller gets an equal share.' : even ? 'Evenly spread: a short walk for everyone. But each seller wonders if a better spot is just along the sand.'
    : rivals === 2 && beach.x.every(v => Math.abs(v - 50) < 3) ? 'Back to back in the middle. Each still gets about half the beach, just as before, but people now walk twice as far. Neither can move without losing customers.'
    : rivals === 3 ? 'Whoever is squeezed in the middle jumps out, and then someone else is in the middle. With three, it never settles.' : 'Each seller edges towards the busiest spot they can find.';
}
const again = (n = rivals) => { rivals = n; beach.reset(n); shown = beach.x.slice(); hist = [EM.Beach.split(beach.x).walk]; [2, 3, 4].forEach(k => $('n' + k).setAttribute('aria-pressed', String(k === n))); saySells(); drawN(); };
const setFair = f => { fair = f; $('nFree').setAttribute('aria-pressed', String(!f)); $('nFair').setAttribute('aria-pressed', String(f)); if (f) again(); else saySells(); setRun(!f); };
const setRun = v => { run = v; $('nPlay').textContent = v ? 'Pause' : 'Let them compete'; };
[2, 3, 4].forEach(n => { $('n' + n).onclick = () => { again(n); if (!fair) setRun(true); }; }); $('nFree').onclick = () => setFair(false); $('nFair').onclick = () => setFair(true);
$('nPlay').onclick = () => { if (fair) setFair(false); else setRun(!run); };
const spot = e => { const b = $('sand').getBoundingClientRect(); return Math.max(0, Math.min(100, ((e.clientX - b.left) / b.width - 0.04) / 0.92 * 100)); };
$('sand').onpointerdown = e => { const p = spot(e); held = beach.x.reduce((b, v, i) => Math.abs(v - p) < Math.abs(beach.x[b] - p) ? i : b, 0); if (Math.abs(beach.x[held] - p) > 8) { held = -1; return; } if (fair) { fair = false; $('nFree').setAttribute('aria-pressed', 'true'); $('nFair').setAttribute('aria-pressed', 'false'); } setRun(false); $('sand').setPointerCapture(e.pointerId); };
$('sand').onpointermove = e => { if (held < 0) return; beach.x[held] = shown[held] = spot(e); saySells(); }; $('sand').onpointerup = $('sand').onpointercancel = () => { held = -1; };
function drawBeach(dt, t) {
  if (run && !fair && held < 0 && t - at > (still ? 500 : 230)) { at = t; beach.step(); hist.push(EM.Beach.split(beach.x).walk); if (hist.length > 240) hist.shift(); saySells(); drawN(); }
  const [g, W, H] = canvas2d($('sand')), night = dark(), X = p => W * (0.04 + 0.92 * p / 100), col = tone(), small = W < 520, shore = H * 0.24, row = H * 0.42, s = EM.Beach.split(beach.x);
  g.fillStyle = night ? '#4b4a4c' : '#f3e3bb'; g.fillRect(0, 0, W, H); g.fillStyle = night ? '#103052' : '#8fc4e8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let x = W; x > -14; x -= 14) g.lineTo(x, shore + Math.sin(x / 60 + (still ? 0 : t / 900)) * 5); g.fill(); g.strokeStyle = night ? 'rgba(255,255,255,.3)' : '#fff'; g.lineWidth = 4; g.stroke();
  shown = beach.x.map((v, i) => shown[i] + (v - shown[i]) * (still || held === i ? 1 : 0.16));
  const z = small ? 15 : 25, gap = z * 2.35, sx = shown.map(X), ord = shown.map((_, i) => i).sort((a, b) => shown[a] - shown[b] || a - b); // draw close carts side by side
  for (let k = 0; k < 12; k++) for (let j = 1; j < ord.length; j++) { const lack = gap - (sx[ord[j]] - sx[ord[j - 1]]); if (lack > 0) { sx[ord[j]] += lack / 2; sx[ord[j - 1]] -= lack / 2; } }
  const h = small ? 16 : 27, py = c => H * 0.64 + c.y * H * 0.31;
  crowd.forEach((c, p) => { g.strokeStyle = css(col[s.who[p]], 0.28); g.lineWidth = 1; g.beginPath(); g.moveTo(X(p + 0.5), py(c) - h); g.lineTo(sx[s.who[p]], row + 6); g.stroke(); });
  crowd.map((c, p) => [c, p]).sort((a, b) => a[0].y - b[0].y).forEach(([c, p]) => { g.fillStyle = css(col[s.who[p]]); person(g, X(p + 0.5), py(c), h, true); });
  shown.map((v, i) => i).forEach(i => { // cart, parasol and seller
    const x = sx[i]; g.fillStyle = night ? '#e4e8ee' : '#fff'; g.fillRect(x - z * 0.75, row - z * 0.75, z * 1.5, z * 0.8); g.fillStyle = css(col[i]); g.fillRect(x - z * 0.75, row - z * 0.35, z * 1.5, z * 0.22); g.fillStyle = '#333'; [-1, 1].forEach(d => { g.beginPath(); g.arc(x + d * z * 0.42, row + z * 0.14, z * 0.19, 0, 7); g.fill(); }); g.strokeStyle = night ? '#ddd' : '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, row - z * 0.75); g.lineTo(x, row - z * 2.1); g.stroke();
    for (let k = 0; k < 6; k++) { const a = Math.PI * (1 + k / 6), b = Math.PI * (1 + (k + 1) / 6); g.fillStyle = k % 2 ? '#fff' : css(col[i]); g.beginPath(); g.moveTo(x, row - z * 1.75); g.arc(x, row - z * 1.75, z * 1.15, a, b); g.fill(); }
  });
}
again(2);

/* ----------------------------------------------------------------- Growth */
let yr = 0, going = false, mine = EM.grow(0.2, 0.03), base = EM.grow(0.2, 0.01), wGet, drawW;
const usd = v => '$' + (Math.round(v / 100) * 100).toLocaleString('en');
function sayGrow() {
  const y = Math.floor(yr), a = base[y], b = mine[y], p = wGet(), q = b / a; $('wYear').textContent = `Year ${y}`;
  figs('wFig', [['Steadyville earns', usd(a), 'per person, a year'], ['Your town earns', usd(b), 'per person, a year'], ['Your town spends', usd(b * (1 - p.save)), `Steadyville spends ${usd(a * 0.8)}`]]);
  $('wSay').textContent = y === 0 ? 'Both towns start equal, on $10,000 a person. Press play and wait a century.' : Math.abs(q - 1) < 0.02 ? 'Neck and neck, because both do the same things.'
    : y < 100 ? `After ${y} ${y === 1 ? 'year' : 'years'} your town earns ${fmt(q)} times as much.` : p.ideas > 0.011 ? `A century on, your town earns ${fmt(q)} times as much, from ${fmt((p.ideas - 0.01) * 100, 2)} extra points a year.`
    : p.ideas < 0.009 ? `Your town has fallen behind, earning ${fmt(q, 2)} times as much. Slower ideas cost more every year.` : q > 1 ? `Saving more made your town ${fmt(q)} times as rich, but the gap stopped growing long ago. ${p.save > 0.34 ? 'So much is being saved that people hardly gain anything to spend.' : ''}` : `Saving less left your town with ${fmt(q, 2)} times the income.`;
}
wGet = sliders('wCtl', [
  { id: 'wIdea', key: 'ideas', name: 'New ideas in your town', h: 'How much better the ways of working get each year. Steadyville: 1%', min: 0, max: 0.03, step: 0.0025, v: 0.03, f: v => fmt(v * 100, 2) + '%' },
  { id: 'wSave', key: 'save', name: 'Saved to build machines', h: 'Steadyville: 20% of income', min: 0.05, max: 0.6, step: 0.05, v: 0.2, f: v => pct(v, 0) },
], p => { mine = EM.grow(p.save, p.ideas); if (drawW) { sayGrow(); drawW(); } });
drawW = plot('wPath', () => mine && ({ h: 210, x: [0, 100], y: [0, Math.max(...mine, ...base) * 1.05], xl: 'years', fy: v => '$' + v / 1000 + 'k', ft: v => usd(v), tx: v => 'Year ' + v, lines: [{ name: 'Your town', c: '--red', p: mine.slice(0, Math.floor(yr) + 1).map((v, i) => [i, v]) }, { name: 'Steadyville', c: '--blue', p: base.slice(0, Math.floor(yr) + 1).map((v, i) => [i, v]) }] }));
const setGo = v => { going = v; $('wPlay').textContent = v ? 'Pause' : yr >= 100 ? 'Play again' : 'Play'; };
$('wPlay').onclick = () => { if (yr >= 100) yr = 0; setGo(!going); }; $('wZero').onclick = () => { yr = 0; setGo(false); sayGrow(); drawW(); };
function drawTowns(dt, t) {
  if (going) { const was = Math.floor(yr); yr = Math.min(100, yr + dt * 9); if (Math.floor(yr) !== was) { sayGrow(); drawW(); } if (yr >= 100) setGo(false); }
  const [g, W, H] = canvas2d($('towns')), night = dark(), i = Math.floor(yr), f = yr - i, val = a => a[i] + (a[Math.min(100, i + 1)] - a[i]) * f, a = val(base), b = val(mine), ground = H - 34, col = [rgb('--blue'), rgb('--red')];
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, night ? '#0a1a30' : '#bcdcf4'); sky.addColorStop(1, night ? '#24344e' : '#f0f7fc'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = night ? '#1f3b34' : '#8dba82'; g.fillRect(0, ground, W, H);
  // one lit window = $1,000 a year; windows shrink together so both towers always fit
  const top = Math.max(a, b) / 1000, wide = W * 0.4; let cell = Math.min(W < 520 ? 15 : 26, Math.sqrt(wide * (ground - 44) / (top * 1.35))); cell = Math.max(4, cell); const cols = Math.max(4, Math.min(Math.floor(wide / cell), Math.ceil(Math.sqrt(top) * 1.15)));
  [[a, W * 0.27, 'Steadyville'], [b, W * 0.73, 'Your town']].forEach(([v, x, name], k) => {
    const n = v / 1000, rows = Math.ceil(n / cols), w = cols * cell, x0 = x - w / 2; g.fillStyle = css(col[k].map(c => c * (night ? 0.55 : 0.85))); 
    for (let q = 0; q < rows; q++) { const c = Math.min(cols, Math.ceil(n - q * cols)); g.fillRect(x0 - 2, ground - (q + 1) * cell, c * cell + 4, cell + 0.6); }
    for (let q = 0; q < Math.ceil(n); q++) { const fill = Math.min(1, n - q), cx = x0 + (q % cols) * cell, cy = ground - ((q / cols | 0) + 1) * cell; g.fillStyle = `rgba(255,${night ? 226 : 246},${night ? 150 : 214},${(0.35 + 0.65 * fill) * (night ? 0.95 : 1)})`; g.fillRect(cx + cell * 0.22, cy + cell * 0.2, cell * 0.56, cell * 0.6); }
    const ph = W < 520 ? 14 : 22; for (let q = 0; q < 5; q++) { g.fillStyle = css(rgb('--ink'), 0.85); person(g, x + (q - 2) * ph * 1.3 + (still ? 0 : Math.sin(t / 1400 + q * 2 + k) * 6), H - 6, ph, true); }
    g.font = `600 ${W < 520 ? 14 : 17}px Literata,Georgia,serif`; g.textAlign = 'center'; g.fillStyle = css(rgb('--ink')); g.fillText(name, x, 24);
  });
}
sayGrow(); drawW();

Object.assign(EMAPI, { beach: () => { fair = false; setFair(false); again(2); setRun(true); }, grow: () => { $('wIdea').value = 0.03; $('wSave').value = 0.2; $('wIdea').dispatchEvent(new Event('input', { bubbles: true })); $('wSave').dispatchEvent(new Event('input', { bubbles: true })); yr = 0; setGo(true); } });
let last = performance.now();
(function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (t - last) / 1000 || 0)); last = t; if (on('beach')) drawBeach(dt, t); if (on('growth')) drawTowns(dt, t); })(last);
}
