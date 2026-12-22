/* Economics atlas, finance: spreading risk, pricing a promise, and good bets that ruin you */
{
const { $, sliders, plot, canvas2d, rgb, mix, on, fmt, pct, still, near, redraws, figs, seg, loop } = EMAPI;
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, usd = v => '$' + (v < 10 ? fmt(v, 2) : Math.round(v).toLocaleString('en'));

/* ----------------------------------------------------------------- Eggs */
const F = EM.futures(); let egGet, egNow = null, egWant, grow = 0;
function sayEggs() {
  const n = egGet().n, end = egWant.map(p => p[80]).sort((a, b) => a - b), lost = end.filter(v => v < 100).length / 260; figs('egFig', [['Yearly swings', pct(EM.risk(n), 0)], ['Futures that lose money', pct(lost, 0)], ['Middle result', usd(end[130])], ['One in twenty is below', usd(end[13])]]);
  $('egSay').textContent = n === 1 ? 'Everything on one company. A few futures are spectacular, but four in ten lose money over 20 years.' : n < 8 ? `With ${n} companies the bad luck of one is often cancelled by the good luck of another. The fan tightens.` : `With ${n} companies the fan barely narrows any more. What is left is risk they all share, like a recession, and no amount of spreading removes it.`;
}
const riskP = plot('egRisk', () => egGet && ({ h: 190, x: [1, 40], y: [0, 0.4], xl: 'companies you own', fy: v => pct(v, 0), ft: v => pct(v, 0), tx: v => v + (v > 1 ? ' companies' : ' company'), dot: [egGet().n, EM.risk(egGet().n)], lines: [{ name: 'Your risk', c: '--blue', w: 3, p: Array.from({ length: 40 }, (_, i) => [i + 1, EM.risk(i + 1)]) }, { name: 'Risk everyone shares', c: '--red', dash: 1, p: [[1, 0.175], [40, 0.175]] }] }));
egGet = sliders('egCtl', [{ id: 'egN', key: 'n', name: 'Companies you own', h: 'Your $100 is split equally between them', min: 1, max: 40, step: 1, v: 1, f: v => String(v) }], p => { egWant = EM.spread(F, p.n); sayEggs(); riskP(); });
egWant = EM.spread(F, 1); sayEggs(); riskP();
[['eg1', 1], ['eg5', 5], ['eg20', 20]].forEach(([id, n]) => { $(id).onclick = () => { $('egN').value = n; $('egN').dispatchEvent(new Event('input', { bubbles: true })); }; }); $('egPlay').onclick = () => { grow = 0; };
function drawEggs(dt) {
  const [g, W, H] = canvas2d($('egFan')), side = Math.min(130, W * 0.2), l = 58, R = W - side - 14, lo = Math.log(4), hi = Math.log(8000), X = t => l + (R - l) * t / 80, Y = v => H - 30 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (H - 44), blue = rgb('--blue'), red = rgb('--red'), soft = rgb('--soft'), line = rgb('--line'); grow = still ? 80 : Math.min(80, grow + dt * 26);
  if (!egNow) egNow = egWant.map(p => p.map(Math.log)); else egNow.forEach((p, i) => { for (let t = 0; t <= 80; t++) p[t] += (Math.log(egWant[i][t]) - p[t]) * (still ? 1 : 0.13); });
  g.font = '13px Literata,Georgia,serif'; g.textAlign = 'right'; for (const v of [10, 100, 1000]) { g.fillStyle = css(soft); g.fillText('$' + v.toLocaleString('en'), l - 8, Y(Math.log(v)) + 4); g.strokeStyle = css(line); g.lineWidth = v === 100 ? 2 : 1; g.beginPath(); g.moveTo(l, Y(Math.log(v))); g.lineTo(W, Y(Math.log(v))); g.stroke(); } g.textAlign = 'center'; g.fillStyle = css(soft); (W < 560 ? [0, 10, 20] : [0, 5, 10, 15, 20]).forEach(y => g.fillText(y ? y + ' years' : 'today', X(y * 4) + (y ? 0 : 14) - (y === 20 ? 12 : 0), H - 8));
  const T = Math.floor(grow); g.lineWidth = 1.1; egNow.forEach(p => { g.strokeStyle = css(p[T] < Math.log(100) ? red : blue, 0.24); g.beginPath(); g.moveTo(X(0), Y(p[0])); for (let t = 1; t <= T; t++) g.lineTo(X(t), Y(p[t])); g.stroke(); });
  const bins = new Array(34).fill(0), bh = (H - 44) / 34; egNow.forEach(p => { bins[Math.min(33, Math.max(0, (p[T] - lo) / (hi - lo) * 34 | 0))]++; }); const top = Math.max(...bins, 30); bins.forEach((n, i) => { const y = H - 30 - (i + 1) * bh; g.fillStyle = css(lo + (i + 0.5) / 34 * (hi - lo) < Math.log(100) ? red : blue); g.fillRect(R + 14, y + 1, n / top * (side - 6), bh - 2); });
}
redraws.push(() => { egNow = null; }); loop('eggs', drawEggs);

/* ----------------------------------------------------------------- Galton: insurance on a share */
const ROWS = 12; let gaGet, balls = [], pileUp = new Array(ROWS + 1).fill(0), paid = 0, count = 0, feed = 0, sideShown = 0;
const clear = () => { balls = []; pileUp.fill(0); paid = count = feed = 0; sayGa(); }, tree = () => { const p = gaGet(); return EM.tree(p.vol, p.K, ROWS); };
function sayGa() {
  const p = gaGet(), T = tree(), avg = count ? paid / count : 0; figs('gaFig', [['Futures tried', count.toLocaleString('en')], ['Average payout so far', '$' + fmt(avg, 2)], ['Fair price', '$' + fmt(T.value, 2), 'from the maths']]);
  $('gaSay').textContent = count < 60 ? `Each ball is one possible year. It bounces up or down 12 times. If it lands below $${p.K}, the insurance pays the difference.` : `Red balls got a payout, blue ones got nothing. Over ${count.toLocaleString('en')} futures the average payout is $${fmt(avg, 2)}. ${Math.abs(avg - T.value) < 0.05 * T.value + 0.1 ? 'That is the fair price, near enough.' : 'More balls bring it closer to the fair price.'}`;
}
gaGet = sliders('gaCtl', [{ id: 'gaV', key: 'vol', name: 'How jumpy the share is', h: 'Typical swing in a year', min: 0.1, max: 0.5, step: 0.05, v: 0.2, f: v => pct(v, 0) }, { id: 'gaK', key: 'K', name: 'Price you are guaranteed', h: 'The share costs $100 today', min: 80, max: 120, step: 5, v: 100, f: v => '$' + v }], () => { clear(); gaP(); });
const gaP = plot('gaPath', () => gaGet && ({ h: 190, x: [0.05, 0.5], y: [0, Math.max(10, EM.bsPut(0.5, gaGet().K)) * 1.05], xl: 'how jumpy the share is', fx: v => pct(v, 0), fy: v => '$' + v, ft: usd, dot: [gaGet().vol, EM.bsPut(gaGet().vol, gaGet().K)], lines: [{ name: 'Fair price of the insurance', c: '--red', w: 3, p: Array.from({ length: 46 }, (_, i) => [0.05 + i / 100, EM.bsPut(0.05 + i / 100, gaGet().K)]) }] }));
clear(); gaP(); $('gaClear').onclick = clear; let fast = false; $('gaFast').onclick = () => { fast = !fast; $('gaFast').setAttribute('aria-pressed', String(fast)); };
function land(k, T, K) { pileUp[k]++; count++; paid += Math.max(0, K - T.end[k]); }
function drawGa(dt) {
  const [g, W, H] = canvas2d($('gaBoard')), T = tree(), K = gaGet().K, blue = rgb('--blue'), red = rgb('--red'), ink = rgb('--ink'), soft = rgb('--soft'), top = 44, mid = H * 0.6, base = H - 28, dx = Math.min(W / (ROWS + 2), 66), rh = (mid - top) / ROWS, X = (r, k) => W / 2 + (k - r / 2) * dx, col = k => T.end[k] < K - 1e-9 ? red : blue;
  if (still || fast) for (let i = 0; i < (still ? 4 : 12) && count < 20000; i++) { let k = 0; for (let r = 0; r < ROWS; r++) k += Math.random() < T.q; land(k, T, K); }
  feed += dt * 22; while (feed > 1 && !still) { feed--; if (balls.length < 90) { const path = [0]; for (let r = 0; r < ROWS; r++) path.push(path[r] + (Math.random() < T.q ? 1 : 0)); balls.push({ path, t: 0 }); } }
  g.font = '600 15px Literata,Georgia,serif'; g.textAlign = 'center'; g.fillStyle = css(ink); g.fillText('Today: $100', W / 2, 18);
  g.fillStyle = css(soft, 0.8); for (let r = 1; r <= ROWS; r++) for (let k = 0; k <= r - 1; k++) { g.beginPath(); g.arc(X(r - 1, k), top + (r - 0.5) * rh, W < 560 ? 2.2 : 3.4, 0, 7); g.fill(); }
  const hiB = Math.max(...pileUp, 24); pileUp.forEach((n, k) => { const x = X(ROWS, k), h = n / hiB * (base - mid - 16); g.fillStyle = css(col(k)); g.fillRect(x - dx * 0.42, base - h, dx * 0.84, h); g.fillStyle = css(soft); if (W > 700 || k % 3 === 0) { g.font = '13px Literata,Georgia,serif'; g.fillText('$' + Math.round(T.end[k]), x, H - 9); } });
  const rad = W < 560 ? 3.4 : 5.6; balls = balls.filter(b => { b.t += dt * 7; const r = Math.floor(b.t); if (r >= ROWS + 2) { land(b.path[ROWS], T, K); return false; } const u = b.t - r; let x, y; if (r < ROWS) { x = X(r, b.path[r]) + (X(r + 1, b.path[r + 1]) - X(r, b.path[r])) * u; y = top + r * rh + rh * (u * u) - Math.sin(u * Math.PI) * 5; } else { x = X(ROWS, b.path[ROWS]); y = mid + (b.t - ROWS) / 2 * (base - pileUp[b.path[ROWS]] / hiB * (base - mid - 16) - mid); } g.fillStyle = css(col(b.path[ROWS]), r < 7 ? 0.9 : 1); g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); return true; });
  if (T.end[0] < K) { let e = 0; while (e < ROWS && T.end[e + 1] < K - 1e-9) e++; const x = X(ROWS, e) + dx / 2; g.setLineDash([5, 5]); g.strokeStyle = css(ink, 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, mid - 4); g.lineTo(x, base); g.stroke(); g.setLineDash([]); g.fillStyle = css(red); g.font = '600 14px Literata,Georgia,serif'; g.textAlign = 'right'; g.fillText('insurance pays', x - 8, mid + 6); g.fillStyle = css(blue); g.textAlign = 'left'; g.fillText('no payout', x + 8, mid + 6); }
  if ((sideShown += dt) > 0.25) { sideShown = 0; sayGa(); }
}
loop('galton', drawGa);

/* ----------------------------------------------------------------- Ruin */
let ruin, ruRun = true, ruAt = 0, ruHist = [], ruGet, ruY = null; const START = 100;
const ruNew = () => { ruin = new EM.Ruin(1000, 1 + (Math.random() * 999 | 0)); ruHist = [[0, 100, 100]]; ruRun = true; ruY = null; $('ruPlay').textContent = 'Pause'; ruFigs(); ruP(); };
const ruFigs = () => { const f = ruGet().f, w = [...ruin.w].sort((a, b) => a - b), mean = START * w.reduce((a, b) => a + Math.exp(b), 0) / 1000, med = START * Math.exp((w[499] + w[500]) / 2), b = ruin.below(); figs('ruFig', [['Round', ruin.t], ['Have less than they started with', pct(b, 0)], ['Person in the middle', usd(med)], ['Richest', usd(START * Math.exp(w[999]))]]);
  $('ruSay').textContent = !ruin.t ? 'A thousand people, $100 each. Heads adds 50% to the bet, tails takes 40%. On average that is a win.' : f > 0.9 ? `The average keeps growing, but only because a handful of people got absurdly lucky. ${b > 0.6 ? 'Almost everyone else is being ground down.' : 'Watch the crowd sink.'}` : f > 0.5 ? 'Still betting too much. The wins can’t repair the losses.' : f > 0.3 ? 'Betting half just about cancels out: the person in the middle goes nowhere.' : f >= 0.2 ? 'Same coin, smaller bets. Now the person in the middle steadily gains. A quarter is the best amount for this coin.' : 'Very safe and rather slow.'; };
const ruP = plot('ruPath', () => ruHist.length > 1 && ({ h: 190, left: 80, x: [0, 200], y: [-2, 4], xl: 'rounds', fy: v => usd(100 * 10 ** v), ft: v => usd(100 * 10 ** v), tx: v => 'Round ' + v, lines: [{ name: 'Average', c: '--blue', p: ruHist.map(h => [h[0], Math.log10(h[1] / 100)]) }, { name: 'Person in the middle', c: '--red', w: 3, p: ruHist.map(h => [h[0], Math.log10(h[2] / 100)]) }] }));
ruGet = sliders('ruCtl', [{ id: 'ruF', key: 'f', name: 'Share of your money you bet', h: 'Each round, on the same coin', min: 0.05, max: 1, step: 0.05, v: 1, f: v => pct(v, 0) }], ruNew); ruNew();
$('ruNew').onclick = ruNew; $('ruPlay').onclick = () => { ruRun = !ruRun; $('ruPlay').textContent = ruRun ? 'Pause' : 'Play'; }; [['ruAll', 1], ['ruQ', 0.25]].forEach(([id, v]) => { $(id).onclick = () => { $('ruF').value = v; $('ruF').dispatchEvent(new Event('input', { bubbles: true })); }; });
function drawRuin(dt, t) {
  if (ruRun && ruin.t < 200 && t - ruAt > (still ? 300 : 130)) { ruAt = t; const f = ruGet().f; ruin.step(f); const w = Float64Array.from(ruin.w).sort(); ruHist.push([ruin.t, START * (1 + 0.05 * f) ** ruin.t, START * Math.exp(w[500])]); ruFigs(); ruP(); }
  const [g, W, H] = canvas2d($('ruField')), lo = Math.log(1e-4), hi = Math.log(1e4), Y = v => H - 16 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (H - 34), blue = rgb('--blue'), red = rgb('--red'), soft = rgb('--soft'), line = rgb('--line'), ink = rgb('--ink'), l = 84;
  g.font = '13px Literata,Georgia,serif'; for (const v of [1e-3, 1e-2, 0.1, 1, 10, 100, 1000]) { const y = Y(Math.log(v)); g.strokeStyle = css(v === 1 ? ink : line); g.lineWidth = 1; g.beginPath(); g.moveTo(l, y); g.lineTo(W, y); g.stroke(); g.fillStyle = css(v === 1 ? ink : soft); g.textAlign = 'right'; g.fillText(v < 0.01 ? '10¢' : usd(v * 100).replace('.00', ''), l - 10, y + 4); }
  if (!ruY) ruY = Float64Array.from(ruin.w); const cx = l + (W - l) / 2, r = Math.max(1.7, Math.min(3.6, W / 330)), rowH = r * 2.1, rows = new Map(), wide = Math.floor((W - l - 10) / (r * 2.15));
  for (let i = 0; i < 1000; i++) { ruY[i] += (ruin.w[i] - ruY[i]) * (still ? 1 : 0.18); let k = Math.round(Y(ruY[i]) / rowH), n; const dir = ruY[i] < 0 ? 1 : -1; while ((n = rows.get(k) || 0) >= wide) k += dir; rows.set(k, n + 1); const s = (n % 2 ? 1 : -1) * Math.ceil(n / 2); g.fillStyle = css(ruin.w[i] < -1e-9 ? red : blue); g.beginPath(); g.arc(cx + s * r * 2.15, k * rowH, r, 0, 7); g.fill(); }
  const mean = Math.log(1 + 0.05 * ruGet().f) * ruin.t, y = Y(mean); g.strokeStyle = css(ink); g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(l, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); g.fillStyle = css(ink); g.textAlign = 'left'; g.font = '600 14px Literata,Georgia,serif'; g.fillText('the average', l + 6, y - 7);
}
loop('ruin', drawRuin);
const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', { bubbles: true })); };
Object.assign(EMAPI, { set, eggs: () => { set('egN', 20); }, galton: () => { set('gaK', 100); set('gaV', 0.4); }, ruin: () => set('ruF', 1) });
}
