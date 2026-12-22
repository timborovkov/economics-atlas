/* Economy machine, lessons 7 to 10: trade, a shared lake, trust, and a central bank. Uses the helpers app.js shares. */
{
const { $, sliders, plot, canvas2d, rgb, mix, on, person, fmt, pct, still, near } = EMAPI;
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, figs = (id, a) => { $(id).innerHTML = a.map(([t, v, s]) => `<div><dt>${t}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`).join(''); };
const push = (set, id) => set.forEach(k => $(k).setAttribute('aria-pressed', String(k === id)));
const dark = () => rgb('--bg')[0] < 100;

/* ----------------------------------------------------------------- Trade */
let sail = false, tGet, boatsAt = 0; const stock = [0, 0];
const setTrade = (a, b, open, rate) => { $('tA').value = a; $('tB').value = b; if (rate) $('tR').value = rate; sail = open; $('tA').dispatchEvent(new Event('input', { bubbles: true })); };
const tradeNow = () => { const p = tGet(); return EM.trade([p.a, p.b], p.rate, sail); };
function tradeSay() {
  push(['tOff', 'tOn'], sail ? 'tOn' : 'tOff'); const p = tGet(), t = tradeNow(), sum = t.meals[0] + t.meals[1], up = [t.meals[0] - 18, t.meals[1] - 12], n = v => fmt(v, v % 1 ? 1 : 0);
  figs('tFig', [['Swift eats', n(t.meals[0]) + ' meals', '18 at best alone'], ['Steady eats', n(t.meals[1]) + ' meals', '12 at best alone'], ['Both together', n(sum) + ' meals', '30 without trade']]);
  $('tSay').textContent = !sail ? (sum > 29.9 ? 'This is the best each island can do alone: 30 meals between them. Now let the boats sail.' : `With no trade, spare ${t.made[0].fish > t.made[0].loaf ? 'fish' : 'bread'} just goes to waste on Swift. A meal needs both.`)
    : !t.loaves ? 'The boats are empty, because nobody has anything spare the other island needs. Move some workers.'
    : up[0] > 0.01 && up[1] > 0.01 ? `Both islands eat better than they ever could alone, with the same people working the same hours.${sum > 41.9 ? ' This is the best split possible.' : ''}`
    : up[0] < -0.01 || up[1] < -0.01 ? `${up[0] < -0.01 ? 'Swift' : 'Steady'} is worse off than going it alone. ${sum > 30 ? 'There is more food overall, but the deal is lopsided. Try another price.' : 'The workers are in the wrong jobs.'}`
    : 'One side gets all the gain at this price. Move the price to share it.';
}
tGet = sliders('tCtl', [
  { id: 'tA', key: 'a', name: 'Bakers on Swift', h: '9 workers. Each lands 6 fish or bakes 3 loaves', min: 0, max: 9, step: 1, v: 6, f: v => `${v} of 9` },
  { id: 'tB', key: 'b', name: 'Bakers on Steady', h: '18 workers. Each lands 1 fish or bakes 2 loaves', min: 0, max: 18, step: 1, v: 6, f: v => `${v} of 18` },
  { id: 'tR', key: 'rate', name: 'Price of a loaf', h: 'Paid in fish. Only matters when boats sail', min: 0.25, max: 3, step: 0.25, v: 1, f: v => `${fmt(v, 2)} fish` },
], tradeSay);
$('tOff').onclick = () => { sail = false; tradeSay(); }; $('tOn').onclick = () => { sail = true; tradeSay(); };
$('tAlone').onclick = () => setTrade(6, 6, false); $('tBest').onclick = () => setTrade(2, 18, true, 1);
const loafAt = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x - s, y - s * 0.62, s * 2, s * 1.24, s * 0.55); g.fill(); };
const fishAt = (g, x, y, s, c, dir = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, s, s * 0.48, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - dir * s * 0.7, y); g.lineTo(x - dir * s * 1.55, y - s * 0.55); g.lineTo(x - dir * s * 1.55, y + s * 0.55); g.fill(); };
function drawTrade(dt, t) {
  const [g, W, H] = canvas2d($('isles')), night = dark(), sea = night ? [16, 48, 82] : [148, 196, 232], sand = night ? [92, 100, 112] : [246, 232, 196], grass = night ? [44, 84, 70] : [122, 176, 112], ink = rgb('--ink'), p = tGet(), T = tradeNow();
  const crust = night ? [214, 160, 98] : [190, 124, 58], silver = night ? [150, 190, 226] : [38, 92, 140], red = rgb('--red'), small = W < 520;
  g.fillStyle = css(sea); g.fillRect(0, 0, W, H); g.strokeStyle = css([255, 255, 255], night ? 0.08 : 0.35); g.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) { const x = (i * 97 + (still ? 0 : t * 0.008)) % (W + 40) - 20, y = 24 + (i * 53) % (H - 30); g.beginPath(); g.arc(x, y, 7, 3.5, 5.9); g.stroke(); }
  const R = W * 0.215, cy = H * 0.47, cx = [W * 0.225, W * 0.775];
  if (sail && T.loaves) { // cargo crosses in lanes
    boatsAt += dt * 0.16; const n = 4, toR = T.loaves > 0; for (let k = 0; k < n * 2; k++) { const right = k % 2 === 0, u = still ? (k + 0.5) / (n * 2) : (boatsAt + k / (n * 2)) % 1, x0 = cx[0] + R * 0.8, x1 = cx[1] - R * 0.8, x = right ? x0 + (x1 - x0) * u : x1 - (x1 - x0) * u, y = cy + (right ? -0.05 : 0.2) * H + Math.sin(t / 500 + k) * 2, s = small ? 8 : 13; g.fillStyle = css(night ? [226, 232, 240] : [255, 255, 255]); g.beginPath(); g.moveTo(x - s * 1.5, y); g.lineTo(x + s * 1.5, y); g.lineTo(x + s, y + s * 0.75); g.lineTo(x - s, y + s * 0.75); g.fill(); g.fillStyle = css(red); g.fillRect(x - s * 1.25, y + s * 0.12, s * 2.5, s * 0.17); (right === toR) ? fishAt(g, x, y - s * 0.45, s * 0.7, css(silver), right ? 1 : -1) : loafAt(g, x, y - s * 0.45, s * 0.7, css(crust)); }
  }
  EM.ISLES.forEach((isle, i) => {
    const x = cx[i], flip = i ? -1 : 1; g.fillStyle = css(sand); g.beginPath(); g.ellipse(x, cy + 6, R, H * 0.27, 0, 0, 7); g.fill(); g.fillStyle = css(grass); g.beginPath(); g.ellipse(x - flip * R * 0.08, cy - 2, R * 0.8, H * 0.2, 0, 0, 7); g.fill();
    const bake = i ? p.b : p.a, h = small ? 19 : 38, cols = i ? 9 : 5, gap = h * (small ? 0.5 : 0.56);
    // bakery
    const tree = (tx, ty, s) => { g.fillStyle = css(night ? [70, 56, 44] : [120, 84, 52]); g.fillRect(tx - s * 0.08, ty - s * 0.4, s * 0.16, s * 0.5); g.fillStyle = css(night ? [30, 66, 54] : [70, 132, 78]); g.beginPath(); g.moveTo(tx - s * 0.42, ty - s * 0.3); g.lineTo(tx, ty - s * 1.35); g.lineTo(tx + s * 0.42, ty - s * 0.3); g.fill(); };
    [[0.68, -0.05], [0.6, 0.02], [0.76, 0.03], [0.05, -0.135], [-0.05, -0.12], [0.14, -0.11], ...(i ? [] : [[0.3, 0.145], [0.4, 0.13]])].forEach(([u, v], k) => tree(x - flip * R * u, cy + H * v, h * (0.8 + (k % 3) * 0.15)));
    const bx = x - flip * R * (i ? 0.2 : 0.22), by = cy - H * 0.02; g.fillStyle = css(night ? [206, 214, 224] : [255, 255, 255]); g.fillRect(bx - h * 0.9, by - h * 0.9, h * 1.8, h * 1.1); g.fillStyle = css(red); g.beginPath(); g.moveTo(bx - h * 1.1, by - h * 0.88); g.lineTo(bx, by - h * 1.6); g.lineTo(bx + h * 1.1, by - h * 0.88); g.fill();
    if (bake && !still) for (let k = 0; k < 3; k++) { const u = (t / 2600 + k / 3) % 1; g.fillStyle = css([255, 255, 255], 0.5 * (1 - u)); g.beginPath(); g.arc(bx + h * 0.55 + u * 8, by - h * 1.5 - u * h * 1.3, 3 + u * 6, 0, 7); g.fill(); }
    for (let k = 0; k < isle.n; k++) { // bakers stand inland, fishers line the shore
      if (k < bake) { g.fillStyle = css(crust); person(g, bx - gap * (cols - 1) / 2 + (k % cols) * gap, by + h * 1.15 + (k / cols | 0) * h * 0.95, h * 0.92, true); }
      else { const j = k - bake, m = isle.n - bake, a = m > 1 ? -0.95 + 1.9 * j / (m - 1) : 0, px = x + flip * Math.cos(a) * R * 0.86, py = cy + 6 + Math.sin(a) * H * 0.235 + h * 0.3; g.fillStyle = css(silver); person(g, px, py, h * 0.92, true); g.strokeStyle = css(ink, 0.7); g.lineWidth = 1; g.beginPath(); g.moveTo(px, py - h * 0.45); g.lineTo(px + flip * h * 0.75, py - h * 0.85 + (still ? 0 : Math.sin(t / 420 + k) * 2)); g.lineTo(px + flip * h * 0.85, py + h * 0.05); g.stroke(); }
    }
    stock[i] += (T.meals[i] - stock[i]) * (still ? 1 : 0.1); // plates on the table
    g.font = `600 ${small ? 14 : 17}px Literata,Georgia,serif`; g.textAlign = 'center'; g.fillStyle = css(ink); g.fillText(i ? 'Steady' : 'Swift', x, small ? 20 : 26); const per = small ? 8 : 12, s = small ? 5 : 11, m = Math.round(stock[i]), w0 = (per - 1) * s * 2.5;
    for (let k = 0; k < m; k++) { const qx = x - w0 / 2 + (k % per) * s * 2.5, qy = H - (small ? 10 : 18) - (k / per | 0) * s * 2.3; g.fillStyle = '#fff'; g.beginPath(); g.arc(qx, qy, s, 0, 7); g.fill(); g.strokeStyle = css([16, 40, 70], 0.35); g.stroke(); fishAt(g, qx - s * 0.05, qy - s * 0.2, s * 0.48, css([38, 92, 140])); loafAt(g, qx + s * 0.1, qy + s * 0.42, s * 0.38, css([190, 124, 58])); }
  });
}
tradeSay();

/* ----------------------------------------------------------------- Lake */
let lake, shoal = [], hulls = [], lakeAt = 0, lakeRun = true, hist = [], lGet;
const lakeNew = () => { lake = new EM.Lake(limits()); hist = [[0, lake.fish, lake.boats]]; shoal = []; hulls = []; lakeRun = true; $('lPlay').textContent = 'Pause'; lakeSay(); drawLP(); };
const limits = () => { const p = lGet(); return { limit: p.limit > 40 ? 99 : p.limit, fee: p.fee }; };
lGet = sliders('lCtl', [
  { id: 'lLim', key: 'limit', name: 'Most boats allowed', min: 5, max: 41, step: 1, v: 41, f: v => v > 40 ? 'no limit' : String(v) },
  { id: 'lFee', key: 'fee', name: 'Yearly licence fee', h: 'As a share of what a boat costs to run', min: 0, max: 5, step: 0.25, v: 0, f: v => pct(v / 2.5, 0) },
], () => { if (lake) { Object.assign(lake.p, limits()); lakeSay(); } });
const drawLP = plot('lPath', () => hist.length > 1 && ({ h: 210, x: [0, 60], y: [0, 1000], xl: 'years', fy: v => v, ft: v => Math.round(v) + '', tx: v => 'Year ' + v, lines: [{ name: 'Fish in the lake', c: '--blue', p: hist.map(h => [h[0], h[1]]) }, { name: 'Boats (×10)', c: '--red', p: hist.map(h => [h[0], h[2] * 10]) }] }));
function lakeSay() {
  const l = lake, f = l.fish, b = l.boats; figs('lFig', [['Fish left', Math.round(f)], ['Boats', Math.round(b)], ['Caught this year', Math.round(l.last)], ['Caught so far', Math.round(l.total).toLocaleString('en')]]);
  $('lSay').textContent = !f ? `Year ${l.year}: the lake is empty, for good. Nobody wanted this. ${Math.round(l.total).toLocaleString('en')} fish were caught in all.`
    : f < 150 ? 'Too few fish are left to find mates. Even with no boats at all, this lake is dying.' : l.year >= 60 ? `After 60 years there are still ${Math.round(f)} fish, and ${Math.round(l.total).toLocaleString('en')} have been caught. This could go on forever.`
    : l.profit > 1 && b < l.p.limit - 0.5 ? 'Boats are making good money, so more keep arriving.' : l.profit < 0 ? 'Boats are losing money, but every fish left behind just goes to someone else.' : b >= l.p.limit - 0.5 ? 'The limit holds. Each boat earns a living and the fish have time to breed.' : 'Boats come and go as the catch rises and falls.';
}
function drawLake(dt, t) {
  if (lakeRun && lake.year < 60 && t - lakeAt > (still ? 200 : 520)) { lakeAt = t; lake.year1(); hist.push([lake.year, lake.fish, lake.boats]); lakeSay(); drawLP(); }
  const [g, W, H] = canvas2d($('lake')), night = dark(), grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, night ? '#123a63' : '#4f9fd6'); grd.addColorStop(1, night ? '#081d36' : '#0b4a80'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const want = Math.round(lake.fish / 4), top = H * 0.2, rnd = Math.random; g.fillStyle = night ? '#0b2036' : '#dcecf8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, top); for (let x = W; x > -12; x -= 12) g.lineTo(x, top + Math.sin(x / 34 + (still ? 0 : t / 700)) * 3); g.fill();
  while (shoal.length < want) shoal.push({ x: rnd() * W, y: top + 24 + rnd() * (H - top - 36), v: (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 26), s: 3.4 + rnd() * 3.6, o: rnd() * 9, a: 0 }); if (shoal.length > want) shoal.splice(want, Math.max(1, (shoal.length - want) / 8 | 0));
  const n = Math.round(lake.boats); while (hulls.length < n) hulls.push({ x: rnd() * W, v: (rnd() < 0.5 ? -1 : 1) * (7 + rnd() * 12), d: 0.25 + rnd() * 0.6, o: rnd() * 9 }); while (hulls.length > n) hulls.pop();
  for (const f of shoal) { if (!still) { f.x += f.v * dt; f.y += Math.sin(t / 900 + f.o) * 0.18; } if (f.x < -12) f.x = W + 12; if (f.x > W + 12) f.x = -12; f.y = Math.max(top + 18, Math.min(H - 10, f.y)); f.a = Math.min(1, f.a + dt * 1.5); fishAt(g, f.x % (W + 24), f.y, f.s, `rgba(255,255,255,${0.35 + 0.5 * f.a * (f.s / 7)})`, Math.sign(f.v)); }
  const s = W < 520 ? 8 : 12; for (const b of hulls) { if (!still) b.x += b.v * dt; if (b.x < -20) b.x = W + 20; if (b.x > W + 20) b.x = -20; const y = top + Math.sin(b.x / 34 + t / 700) * 3 - 2, d = Math.sign(b.v), deep = (H - top) * b.d; g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 1; g.beginPath(); g.moveTo(b.x - d * s, y); g.lineTo(b.x - d * s * 2.2, y + deep); g.stroke(); g.beginPath(); g.arc(b.x - d * s * 2.2, y + deep, s * 0.8, 0, Math.PI); g.moveTo(b.x - d * s * 2.2 - s * 0.8, y + deep); g.lineTo(b.x - d * s * 2.2 + s * 0.8, y + deep); g.stroke(); g.fillStyle = css(rgb('--red')); g.beginPath(); g.moveTo(b.x - s * 1.4, y - s * 0.4); g.lineTo(b.x + s * 1.4, y - s * 0.4); g.lineTo(b.x + s * 0.9, y + s * 0.45); g.lineTo(b.x - s * 0.9, y + s * 0.45); g.fill(); g.fillStyle = night ? '#dfe6ee' : '#fff'; g.fillRect(b.x - d * s * 0.7 - s * 0.35, y - s * 1.05, s * 0.8, s * 0.65); }
}
$('lNew').onclick = lakeNew; $('lPlay').onclick = () => { lakeRun = !lakeRun; $('lPlay').textContent = lakeRun ? 'Pause' : 'Play'; }; lakeNew();

/* ----------------------------------------------------------------- Trust */
const trust = new EM.Trust(151, 1.85); let pAt = 0, pRun = true, pHist = [], pWay = 'one', pSpeed = 110; trust.one();
const pic = document.createElement('canvas'); pic.width = pic.height = 151;
const pGet = sliders('pCtl', [{ id: 'pB', key: 'b', name: 'How much cheating pays', h: 'Two honest neighbours earn 1 each', min: 1, max: 1.98, step: 0.01, v: 1.85, f: v => fmt(v, 2) }], p => { trust.b = p.b; });
const pStart = way => { pWay = way; push(['pOne', 'pRand'], way === 'one' ? 'pOne' : 'pRand'); way === 'one' ? trust.one() : trust.random(0.1); pHist = [[0, trust.honest()]]; pRun = true; $('pPlay').textContent = 'Pause'; trustSay(); };
function trustSay() {
  const h = trust.honest(); figs('pFig', [['Round', trust.round], ['Honest', pct(h, 0)], ['Cheats', pct(1 - h, 0)]]);
  $('pSay').textContent = trust.round < 2 ? (pWay === 'one' ? 'One cheat, right in the middle. Everyone else is honest.' : 'One in ten is a cheat, scattered at random.') : trust.mix ? (h < 0.2 ? 'With strangers all round, cheats are never recognised or avoided. Honesty has nearly vanished.' : 'Everyone now deals with strangers, and cheats are racing ahead.')
    : h > 0.98 ? 'The cheats can’t get far. Honest neighbours do better together.' : h > 0.6 ? 'Cheats spread where they find honest people to exploit, but clusters of honest neighbours hold out.' : 'Neither side ever wins. Honest groups grow, get exploited at the edges, and grow back somewhere else.';
}
const drawPP = plot('pPath', () => pHist.length > 1 && ({ h: 170, x: [0, Math.max(100, pHist.at(-1)[0])], y: [0, 1], xl: 'rounds', fy: v => pct(v, 0), tx: v => 'Round ' + v, ft: v => pct(v, 0) + ' honest', lines: [{ name: 'Honest', c: '--blue', p: pHist }] }));
function paintTrust() {
  const c = $('grid'), [g, W, H] = canvas2d(c), q = pic.getContext('2d'), I = q.createImageData(151, 151), blue = rgb('--blue'), red = rgb('--red'), bright = dark() ? [255, 255, 255] : [255, 255, 255], soft = mix(blue, bright, 0.55), hot = mix(red, bright, 0.55);
  for (let i = 0; i < 151 * 151; i++) { const s = trust.s[i], w = trust.was[i], k = s ? (w ? blue : soft) : (w ? hot : red); I.data.set([k[0], k[1], k[2], 255], i * 4); }
  q.putImageData(I, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(pic, 0, 0, W, H);
}
$('pOne').onclick = () => pStart('one'); $('pRand').onclick = () => pStart('rand');
const setMix = m => { trust.mix = m; push(['pNear', 'pMix'], m ? 'pMix' : 'pNear'); trustSay(); }; $('pNear').onclick = () => setMix(false); $('pMix').onclick = () => setMix(true);
$('pPlay').onclick = () => { pRun = !pRun; $('pPlay').textContent = pRun ? 'Pause' : 'Play'; };
let brush = null; const dab = e => { const r = $('grid').getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 151), y = Math.floor((e.clientY - r.top) / r.height * 151); if (x < 0 || y < 0 || x > 150 || y > 150) return; if (brush === null) brush = trust.s[y * 151 + x] ? 0 : 1; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((y + j + 151) % 151) * 151 + (x + i + 151) % 151; trust.s[k] = brush; trust.was[k] = brush; } paintTrust(); };
$('grid').onpointerdown = e => { brush = null; dab(e); }; $('grid').onpointermove = e => { if (brush !== null && e.buttons) dab(e); }; addEventListener('pointerup', () => { brush = null; });
pStart('one'); EMAPI.redraws.push(paintTrust);

/* ----------------------------------------------------------------- Central bank */
let cb = null, cbLog = [], cbAt = 0, cbMode = 'you', cbNews = [], cbMiss = 0; const needle = { inf: 2, job: 5 };
const vGet = sliders('vCtl', [{ id: 'vRate', key: 'rate', name: 'Your interest rate', h: 'Higher makes loans dearer, so people spend less', min: 0, max: 15, step: 0.25, v: 3, f: v => fmt(v, 2) + '%' }], () => {});
const scoreRule = seed => { const b = new EM.Bank(seed); let m = 0, j = 0; for (let q = 0; q < 48; q++) { b.step(EM.Bank.rule(b)); m += Math.abs(b.inf - 2) / 48; j += b.jobless() / 48; } return [m, j]; };
function cbStart(mode, seed = 1 + (Math.random() * 900 | 0)) { cbMode = mode; cb = new EM.Bank(seed); cb.seed = seed; cbLog = [[0, 2, 5, 3]]; cbMiss = 0; $('vRate').value = 3; $('vRate').dispatchEvent(new Event('input', { bubbles: true })); $('vSay').textContent = mode === 'you' ? 'You’re in charge. Keep price rises near 2% a year.' : 'The autopilot is steering. Watch the slider move.'; $('vYou').textContent = 'Restart'; cbAt = performance.now() + 600; cbFigs(); drawV(); }
const cbFigs = () => figs('vFig', [['Year', `${Math.min(12, 1 + (cb.q / 4 | 0))} of 12`], ['A $20 shop now costs', '$' + fmt(cb.price / 5, 2)]]);
const drawV = plot('vPath', () => cb && ({ h: 230, x: [0, 12], y: [Math.min(-1, ...cbLog.map(c => c[1])) - 0.5, Math.max(8, ...cbLog.map(c => Math.max(c[1], c[2], c[3]))) + 0.5], xl: 'years', fy: v => v + '%', ft: v => fmt(v) + '%', tx: v => 'Year ' + fmt(v), lines: [{ name: 'Price rises', c: '--red', p: cbLog.map(c => [c[0], c[1]]) }, { name: 'Out of work', c: '--blue', p: cbLog.map(c => [c[0], c[2]]) }, { name: 'Interest rate', c: '--soft', dash: 1, p: cbLog.map(c => [c[0], c[3]]) }] }));
function cbTick(t) {
  if (!cb || cb.q >= 48 || t - cbAt < (still ? 900 : 620)) return; cbAt = t;
  if (cbMode === 'auto') { $('vRate').value = EM.Bank.rule(cb); EMAPI.show(vGet); }
  const rate = +$('vRate').value; cb.step(rate); cbMiss += Math.abs(cb.inf - 2) / 48; cbLog.push([cb.q / 4, cb.inf, cb.jobless(), rate]); cbFigs(); drawV(); const q = cb.q - 1, say = $('vSay');
  if (cb.q >= 48) {
    const [m, j] = scoreRule(cb.seed), avg = cbLog.slice(1).reduce((s, c) => s + c[2], 0) / 48; $('vYou').textContent = 'Play again';
    say.textContent = `Time’s up. Price rises were ${fmt(cbMiss)} points off target on average, with ${fmt(avg)}% out of work.` + (cbMode === 'auto' ? ' Now see if you can do better.' : ` The autopilot, facing the same shocks, was ${fmt(m)} off with ${fmt(j)}% out of work. ${cbMiss < m && avg <= j + 0.2 ? 'You beat it.' : cbMiss < m ? 'You held prices better, but it cost jobs.' : avg < j ? 'You saved jobs, but let prices run.' : 'Hard, isn’t it?'}`);
  } else if (q === cb.oil) say.textContent = 'News: oil prices jump. Everything that moves by lorry costs more.'; else if (q === cb.slump) say.textContent = 'News: shoppers lose their nerve and stop spending.';
  else if (q === cb.oil + 5) say.textContent = cb.inf > 4 ? 'The oil shock is over, but people now expect higher prices and ask for higher pay.' : 'The oil shock has passed and prices are calm.'; else if (q === cb.slump + 5) say.textContent = cb.jobless() > 6 ? 'Shops are quiet and jobs are scarce. Cheaper loans would help.' : 'Spending is coming back.';
}
function drawDials() {
  const [g, W, H] = canvas2d($('dials')), ink = rgb('--ink'), soft = rgb('--soft'), blue = rgb('--blue'), red = rgb('--red'), line = rgb('--line'), R = Math.min(W * 0.2, H * 0.58), y = H * 0.66;
  const v = cb ? [cb.inf, cb.jobless()] : [2, 5]; needle.inf += (v[0] - needle.inf) * (still ? 1 : 0.07); needle.job += (v[1] - needle.job) * (still ? 1 : 0.07);
  [['Prices rise by', needle.inf, -2, 12, [1, 3], red], ['Out of work', needle.job, 0, 14, [3.5, 5.7], blue]].forEach(([name, val, lo, hi, ok, col], i) => {
    const x = W * (i ? 0.75 : 0.25), A = u => Math.PI * (0.92 + 1.16 * Math.max(0, Math.min(1, (u - lo) / (hi - lo)))); g.lineCap = 'butt'; g.lineWidth = R * 0.17; g.strokeStyle = css(line); g.beginPath(); g.arc(x, y, R, A(lo), A(hi)); g.stroke(); g.strokeStyle = css(col, 0.85); g.beginPath(); g.arc(x, y, R, A(ok[0]), A(ok[1])); g.stroke();
    g.font = '13px Literata,Georgia,serif'; g.textAlign = 'center'; g.fillStyle = css(soft); for (let u = lo; u <= hi; u += 2) { const a = A(u); if (R > 90 || u % 4 === 0) g.fillText(u, x + Math.cos(a) * R * 0.77, y + Math.sin(a) * R * 0.77 + 4); }
    const a = A(val); g.strokeStyle = css(ink); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * R * 0.15, y - Math.sin(a) * R * 0.15); g.lineTo(x + Math.cos(a) * R * 0.64, y + Math.sin(a) * R * 0.64); g.stroke(); g.fillStyle = css(ink); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
    g.font = '600 24px Literata,Georgia,serif'; g.fillText(fmt(val) + '%', x, y + R * 0.42 + 12); g.font = '15px Literata,Georgia,serif'; g.fillStyle = css(soft); g.fillText(name, x, y + R * 0.42 + 34);
  });
}
$('vYou').onclick = () => cbStart('you'); $('vAuto').onclick = () => cbStart('auto', cb?.seed); $('vSay').textContent = 'Twelve years, two nasty surprises. Press “Take the controls”.'; figs('vFig', [['Year', '1 of 12'], ['A $20 shop now costs', '$20.00']]);

/* ----------------------------------------------------------------- What the lessons can press */
Object.assign(EMAPI, { trade: () => setTrade(2, 18, true, 1), lake: () => { $('lLim').value = 41; $('lFee').value = 0; $('lLim').dispatchEvent(new Event('input', { bubbles: true })); $('lFee').dispatchEvent(new Event('input', { bubbles: true })); lakeNew(); }, trust: () => { $('pB').value = 1.85; $('pB').dispatchEvent(new Event('input', { bubbles: true })); setMix(false); pStart('one'); }, bank: () => cbStart('auto', 1) });
let last = performance.now();
(function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (t - last) / 1000 || 0)); last = t;
  if (on('trade')) drawTrade(dt, t); if (on('fishing')) drawLake(dt, t);
  if (on('trust') && pRun && t - pAt > (still ? 700 : pSpeed)) { pAt = t; paintTrust(); if (trust.round < 400) { trust.step(); pHist.push([trust.round, trust.honest()]); trustSay(); drawPP(); } }
  if (on('inflation')) { cbTick(t); drawDials(); }
})(last);
}
