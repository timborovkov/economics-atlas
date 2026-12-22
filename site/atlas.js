/* Economics atlas: the map on the cover, one plate at a time, and the routes between them */
{
const { $, rgb, still, redraws } = EMAPI;
const FIELDS = { markets: ['Markets', '#f7c948'], together: ['Living together', '#9bd18b'], whole: ['Whole economies', '#f59e7a'], minds: ['Behaviour', '#f4a6c0'], money: ['Finance', '#b7aaf0'], complex: ['Complexity', '#7fd0d6'], games: ['Strategy', '#e6eaf0'] };
/* id: field, name on the map, place on the wide map, place on the narrow map, icon */
const box = (x, y, w, h, c = 'w') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`, dot = (x, y, r, c = 'w') => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`, path = (d, c = 'n') => `<path d="${d}" class="${c}"/>`;
const man = (x, y, h, c) => dot(x, y - h * 0.8, h * 0.2, c) + path(`M${x - h * 0.2} ${y}V${y - h * 0.38}a${h * 0.2} ${h * 0.2} 0 0 1 ${h * 0.4} 0V${y}Z`, c);
const PLATES = {
  prices: ['markets', 'Prices', [612, 118], [68, 78], path('M8 14h20v10a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8Z', 'w') + path('M28 17h3a4 4 0 0 1 0 9h-3M14 4q-3 3 0 6M21 4q-3 3 0 6') + box(8, 14, 20, 4, 'r')],
  beach: ['markets', 'Rivals', [735, 88], [200, 58], path('M20 12V36', 'n') + path('M4 18a16 14 0 0 1 32 0Z', 'w') + path('M14 18a6 14 0 0 1 12 0Z', 'r')],
  trade: ['markets', 'Trade', [738, 205], [330, 92], path('M4 25h32l-6 9H10Z', 'r') + path('M20 4v21', 'n') + path('M18 6v16H7Z', 'w') + path('M22 9v13h9Z', 'w')],
  fishing: ['together', 'Sharing', [958, 118], [70, 250], path('M4 20q12-13 24 0l8-7v14l-8-7q-12 13-24 0Z', 'b') + dot(11, 19, 1.8, 'w')],
  trust: ['together', 'Trust', [1086, 150], [200, 238], [0, 1, 2].flatMap(y => [0, 1, 2].map(x => box(5 + x * 10, 5 + y * 10, 10, 10, (x + y) % 2 ? 'w' : x === 1 ? 'r' : 'b'))).join('')],
  smoke: ['together', 'Smoke', [1010, 226], [330, 260], path('M3 36V22l8 5v-5l8 5v-5l8 5v9Z', 'r') + path('M29 36L30 16h5l1 20Z', 'w') + dot(31, 11, 3.6, 'k') + dot(25, 7, 3, 'k') + dot(18, 5, 2.2, 'k')],
  growth: ['whole', 'Growth', [490, 372], [70, 428], box(5, 25, 8, 10, 'b') + box(16, 16, 8, 19, 'b') + box(27, 4, 8, 31, 'r')],
  households: ['whole', 'Inequality', [620, 344], [200, 408], man(8, 35, 14, 'b') + man(19, 35, 21, 'b') + man(31, 35, 31, 'r')],
  inflation: ['whole', 'Inflation', [742, 392], [330, 438], path('M4 28a16 16 0 0 1 32 0Z', 'w') + path('M20 28L28 16', 'n') + dot(20, 28, 2.6, 'r')],
  debt: ['whole', 'Debt', [676, 480], [132, 530], path('M3 24C8 8 12 8 16 22S24 36 27 14L31 4L36 34', 'n')],
  lending: ['whole', 'Lending', [548, 480], [268, 536], path('M4 14L20 5L36 14Z', 'w') + box(7, 14, 5, 14, 'b') + box(17.5, 14, 5, 14, 'b') + box(28, 14, 5, 14, 'b') + box(4, 28, 32, 5, 'w') + dot(31, 31, 6.5, 'r')],
  losses: ['minds', 'Loss', [110, 362], [70, 700], dot(12, 14, 9, 'b') + path('M12 10v8M8 14h8') + dot(27, 26, 11, 'r') + path('M22 26h10')],
  tomorrow: ['minds', 'Tomorrow', [238, 312], [200, 680], box(5, 8, 30, 27, 'w') + box(5, 8, 30, 7, 'r') + path('M12 4v7M28 4v7M12 22h4M20 22h4M12 29h4') + path('M26 27l3 3 5-7')],
  herd: ['minds', 'Crowds', [236, 436], [330, 710], man(8, 27, 17, 'b') + man(18, 24, 17, 'b') + man(28, 27, 17, 'b') + man(13, 36, 19, 'b') + man(24, 36, 19, 'b') + man(35, 36, 19, 'r')],
  eggs: ['money', 'Eggs', [900, 430], [70, 872], path('M10 20a5 7 0 0 1 10 0ZM20 20a5 7 0 0 1 10 0Z', 'w') + path('M15 18a5 7 0 0 1 10 0Z', 'b') + path('M4 20h32l-5 14H9Z', 'r')],
  galton: ['money', 'Promises', [1026, 404], [200, 852], [[20, 6], [14, 14], [26, 14], [8, 22], [20, 22], [32, 22]].map(p => dot(p[0], p[1], 2.4, 'k')).join('') + box(3, 31, 9, 5, 'r') + box(13, 27, 14, 9, 'b') + box(28, 32, 9, 4, 'b')],
  ruin: ['money', 'Ruin', [1112, 500], [330, 882], path('M8 12L20 6L32 12V27L20 34L8 27Z', 'w') + path('M8 12L20 18L32 12M20 18V34') + dot(20, 12, 1.8, 'k') + dot(14, 22, 1.8, 'k') + dot(26, 26, 1.8, 'k') + dot(26, 20, 1.8, 'k')],
  contagion: ['money', 'Banks', [996, 552], [132, 976], path('M8 10L28 8L32 28L12 32Z M8 10L32 28') + dot(8, 10, 5, 'r') + dot(28, 8, 5, 'b') + dot(32, 28, 5, 'b') + dot(12, 32, 5, 'r')],
  chaos: ['money', 'Bubbles', [868, 546], [270, 980], dot(16, 23, 12, 'w') + dot(30, 11, 7, 'r') + dot(32, 30, 4, 'b') + path('M9 21a7 7 0 0 1 5-5')],
  cities: ['complex', 'Cities', [96, 632], [70, 1144], box(5, 18, 9, 18, 'w') + box(15, 5, 10, 31, 'b') + box(26, 13, 9, 23, 'r') + path('M9 23h1M9 29h1M19 11h2M19 17h2M19 23h2M30 19h1M30 26h1')],
  neighbours: ['complex', 'Neighbours', [224, 600], [200, 1124], path('M3 18L11 10L19 18V34H3Z', 'b') + path('M21 18L29 10L37 18V34H21Z', 'r') + box(9, 25, 4, 9, 'w') + box(27, 25, 4, 9, 'w')],
  cascade: ['complex', 'Avalanches', [356, 636], [330, 1154], path('M3 35L18 8L24 17L28 12L38 35Z', 'w') + path('M18 8L24 17L22 24L27 35H15L19 25Z', 'r')],
  yard: ['complex', 'Yard sale', [166, 740], [132, 1246], dot(17, 21, 14, 'r') + dot(34, 10, 3, 'b') + dot(35, 20, 2.4, 'b') + dot(33, 30, 3, 'b') + dot(29, 5, 2, 'b')],
  web: ['complex', 'Networks', [300, 742], [268, 1252], path('M20 20L6 8M20 20L34 7M20 20L35 25M20 20L23 36M20 20L5 27M34 7L35 25M6 8L5 27') + dot(20, 20, 7.5, 'r') + dot(6, 8, 3.4, 'b') + dot(34, 7, 4.2, 'b') + dot(35, 26, 3.4, 'b') + dot(23, 35, 3.4, 'b') + dot(5, 27, 3.4, 'b')],
  traffic: ['games', 'Traffic', [530, 676], [70, 1414], path('M7 32V23l4-9h18l4 9v9Z', 'r') + path('M11 22l2.5-5.5h13L29 22Z', 'w') + box(8, 32, 6, 4, 'k') + box(26, 32, 6, 4, 'k') + dot(12, 27, 1.8, 'w') + dot(28, 27, 1.8, 'w') + path('M20 3v5M12 5l2 4M28 5l-2 4')],
  auction: ['games', 'Auctions', [658, 644], [200, 1394], path('M8 14L20 4L27 12L15 22Z', 'r') + path('M20 16L35 32L31 35L16 20Z', 'w') + box(3, 31, 18, 5, 'b')],
  voting: ['games', 'Votes', [784, 690], [330, 1424], box(5, 18, 30, 18, 'b') + box(12, 3, 16, 17, 'w') + path('M16 10l3 4 6-7') + path('M9 20H31')],
  matching: ['games', 'Pairs', [594, 762], [132, 1518], man(11, 36, 25, 'b') + man(29, 36, 25, 'r') + path('M20 11c-3-5-9-2-6 2l6 5l6-5c3-4-3-7-6-2Z', 'w')],
  lemons: ['games', 'Lemons', [730, 774], [268, 1522], path('M4 21c4-12 18-15 27-7l5 1-2 5c0 13-20 17-28 5Z', 'w') + path('M13 19q4-5 10-5') + path('M28 10q0-6 6-7q1 6-6 7Z', 'b') + dot(16, 26, 1.4, 'r') + dot(23, 25, 1.4, 'r')],
};
const LINKS = [
  ['prices', 'beach', 'Prices bring buyers and sellers together. Rivals decide where they stand.'], ['prices', 'inflation', 'One price is set by a market. All prices rising at once is something else.'], ['beach', 'cities', 'Sellers crowd together, and so do whole cities.'],
  ['trade', 'growth', 'Trading and growing are two ways to get more from the same people.'], ['trade', 'trust', 'No one ships bread to a stranger they expect to be cheated by.'], ['fishing', 'trust', 'Shared things last where people can trust each other.'],
  ['fishing', 'tomorrow', 'In both, the future pays for what is easy today.'], ['growth', 'households', 'How big the pie is, and who gets which slice.'], ['households', 'yard', 'Two ways that luck alone can split people apart.'],
  ['inflation', 'debt', 'Raising rates cools prices, and makes every debt heavier.'], ['debt', 'contagion', 'When debts go bad, lenders fall too.'], ['losses', 'eggs', 'Spreading your money makes the losses you see smaller.'], ['losses', 'galton', 'Insurance exists because losses hurt.'],
  ['tomorrow', 'growth', 'Saving early matters most, and it is the easiest thing to put off.'], ['herd', 'chaos', 'Copying each other is how bubbles inflate.'], ['herd', 'neighbours', 'Small personal choices, large shared results.'], ['eggs', 'ruin', 'Betting less and spreading wider solve the same problem.'],
  ['ruin', 'yard', 'The same coin flips, played alone and played against each other.'], ['contagion', 'cascade', 'Failures and avalanches spread the same way, from neighbour to neighbour.'], ['chaos', 'cascade', 'Two reasons big crashes don’t need a big cause.'], ['cities', 'neighbours', 'How cities form, and how they divide.'],
  ['smoke', 'fishing', 'Clean air and full lakes: everyone uses them and nobody owns them.'], ['smoke', 'traffic', 'Smoke and jams both land on other people, and a price can help with both.'], ['smoke', 'prices', 'A price can steer people, even when it is set on purpose.'],
  ['lending', 'debt', 'Lending makes money. It also makes debt.'], ['lending', 'contagion', 'The same banks, seen from the inside and from above.'], ['lending', 'inflation', 'The central bank’s lever works by making loans cost more or less.'],
  ['web', 'contagion', 'Hubs hold a network together, until one of them fails.'], ['web', 'cities', 'Big gets bigger, among cities and among websites.'], ['web', 'herd', 'We link to what others link to, and copy what others do.'],
  ['traffic', 'beach', 'Everyone makes their best move, and everyone ends up worse off.'], ['auction', 'chaos', 'Those who are most hopeful set the price.'], ['auction', 'lemons', 'In both, what the others know should change what you pay.'],
  ['voting', 'neighbours', 'What a group ends up with may not be what its members want.'], ['voting', 'matching', 'Two problems that no price can solve, so the rules matter.'], ['matching', 'trust', 'What makes a deal last, once it is made?'], ['lemons', 'trust', 'Trust keeps a market alive where buyers can’t see what they get.'],
];
COURSE.start();
const ids = Object.keys(PLATES), sections = [...document.querySelectorAll('section')], q = id => $(id).querySelector('h2').textContent;
let done = {}; const read = () => { try { done = JSON.parse(localStorage.getItem('em-done') || '{}'); } catch {} };

/* ---------------------------------------------------------------- The map */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }, fbm = (x, y) => noise(x, y) * 0.52 + noise(x * 2.1 + 7, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 3) * 0.14 + noise(x * 8.9, y * 8.9) * 0.07;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let laid = 0, spots = {}, wet = () => true;
function lay() {
  const map = $('map'), W = map.clientWidth; if (!W) return; const wide = W >= 900, k = wide ? Math.min(1.16, W / 1220) : 1, ox = wide ? (W - 1200 * k) / 2 : 0, night = rgb('--bg')[0] < 100, key = W + '|' + night; if (key === laid) return; laid = key;
  const H = Math.round(wide ? 860 * k : 1784); map.style.height = H + 'px'; map.classList.toggle('wide', wide);
  spots = Object.fromEntries(ids.map(id => { const [, , a, b] = PLATES[id]; return [id, wide ? [ox + a[0] * k, a[1] * k] : [W / 2 + (b[0] - 200) / 400 * Math.min(W, 480), b[1] + 176]]; }));
  /* land is where the pull of the places adds up; every field pulls for itself, so straits stay open between islands */
  const cell = 4, gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, f = new Float32Array(gw * gh), own = new Uint8Array(gw * gh), relief = new Float32Array(gw * gh), names = Object.keys(FIELDS), pts = ids.map(id => [...spots[id], names.indexOf(PLATES[id][0])]), R = wide ? 74 * k : Math.min(74, 58 + W / 40), R2 = R * R;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const px = x * cell, py = y * cell, s = names.map(() => 0); for (const p of pts) { const d = ((px - p[0]) ** 2 + ((py - p[1] - 8) * 1.12) ** 2) / R2; if (d < 9) s[p[2]] += Math.exp(-d); } let a = 0, b = 0, o = 0; s.forEach((v, i) => { if (v > a) { b = a; a = v; o = i; } else if (v > b) b = v; }); const i = y * gw + x, n = fbm(px / 62, py / 62); f[i] = a - b * 0.95 + (n - 0.5) * 0.52; own[i] = o; relief[i] = fbm(px / 46 + 40, py / 46); }
  const slope = new Float32Array(gw * gh); for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) { const i = y * gw + x; slope[i] = relief[i + 1] + relief[i + gw] - 2 * relief[i]; } wet = (x, y) => f[Math.min(gh - 1, Math.max(0, Math.round(y / cell))) * gw + Math.min(gw - 1, Math.max(0, Math.round(x / cell)))] < 0.36;
  const c = $('mapC'), D = Math.min(2, devicePixelRatio || 1) > 1 && W < 1700 ? 2 : 1, cw = Math.round(W * D), chh = H * D; c.width = cw; c.height = chh; const g = c.getContext('2d'), I = g.createImageData(cw, chh), out = I.data;
  const sea = (night ? ['#061a30', '#08213c', '#0b2a4b', '#10365d', '#174674'] : ['#0a3f72', '#0d4b85', '#125a9b', '#1f6fb3', '#3b8bc9']).map(hex), land = names.map(n => { const v = hex(FIELDS[n][1]); return night ? v.map(u => u * 0.8) : v; }), sand = night ? [205, 196, 170] : [255, 246, 222], coast = 0.4;
  for (let y = 0; y < chh; y++) { const fy = y / D / cell, j = fy | 0, v = fy - j; for (let x = 0; x < cw; x++) {
    const fx = x / D / cell, i0 = fx | 0, u = fx - i0, i = j * gw + i0, w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v, h = f[i] * w00 + f[i + 1] * w10 + f[i + gw] * w01 + f[i + gw + 1] * w11; let col;
    if (h > coast) { const tilt = slope[i] * w00 + slope[i + 1] * w10 + slope[i + gw] * w01 + slope[i + gw + 1] * w11, L = land[own[i]], high = step(coast, 1.35, h), s = 1 + Math.max(-0.2, Math.min(0.16, tilt * 1.9)) * (0.35 + high); col = L.map(z => z * s); col = lerp(col, [255, 255, 255], high * (night ? 0.05 : 0.16)); if (h < coast + 0.045) col = lerp(sand, col, step(0.012, 0.045, h - coast)); }
    else { const d = (coast - h) / 0.105, b = Math.min(4, d | 0), e = d - b; col = lerp(sea[4 - b], sea[Math.max(0, 3 - b)], step(0.9, 1, e)); if (h > coast - 0.012) col = lerp(col, sand, 0.7); }
    const o = (y * cw + x) * 4; out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255;
  } }
  g.putImageData(I, 0, 0); g.setTransform(D, 0, 0, D, 0, 0); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 1.4;
  /* small scenery fills the empty land, each island its own kind; it keeps clear of places and names */
  const at = (x, y) => f[Math.min(gh - 1, y / cell | 0) * gw + Math.min(gw - 1, x / cell | 0)], put = [], free = (x, y, d) => pts.every(p => Math.abs(x - p[0]) > 66 || y < p[1] - 36 || y > p[1] + 76) && put.every(p => Math.hypot(p[0] - x, p[1] - y) > d);
  const shape = (d, c) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } g.stroke(p); }, dark = 'rgba(16,36,60,.62)';
  const DRAW = [(w) => { shape('M0 0Q2-9 1-16'); shape('M1-16Q-8-20-11-13M1-16Q-5-24-11-21M1-16Q10-20 13-13M1-16Q7-24 13-21'); }, () => { shape('M0 0V-6'); shape('M-7-6a7 8 0 1 1 14 0Z', '#5fa556'); }, () => { shape('M-11 0V-9l7-5v5l7-5v14Z', '#fff'); shape('M4-14V-22H8V-11'); shape('M7-25q3-5 8-3'); }, () => { shape('M0 0V-7'); shape('M-6-8a5 5 0 0 1 2-8a5 5 0 0 1 9 2a4 4 0 0 1 0 7Z', '#fff'); }, () => { shape('M-11-10L0-17L11-10Z', '#fff'); shape('M-8-10V-2M0-10V-2M8-10V-2M-11 0H11'); }, () => { shape('M-14 0L-4-17L2-8L6-13L15 0Z', '#5fb3ba'); shape('M-4-17L-7-11L-4-9L-1-12Z', '#fff'); }, () => { shape('M-8 0q5-5 4-11h8q-1 6 4 11Z', '#fff'); shape('M-4.5-11a5 5 0 1 1 9 0Z', '#d62839'); }];
  for (let k = 0; k < 2600; k++) { const x = hash(k, 1) * W, y = hash(k, 2) * H; if (x < 20 || x > W - 20 || y < 30) continue; const v = at(x, y);
    if (v > coast + 0.13 && at(x, y - 20) > coast + 0.03 && at(x - 14, y) > coast + 0.05 && at(x + 14, y) > coast + 0.05 && free(x, y, 31)) { put.push([x, y]); g.save(); g.translate(x, y); g.strokeStyle = dark; const o = own[(y / cell | 0) * gw + (x / cell | 0)]; DRAW[o](); g.restore(); }
    else if (k < 700 && v < 0.12 && at(x + 16, y) < 0.12 && free(x, y, 70) && !(wide ? x < 560 && y < 190 : y < 150)) { put.push([x, y]); g.save(); g.translate(x, y); g.strokeStyle = 'rgba(255,255,255,.34)'; shape('M-12 0q4-5 8 0t8 0 8 0M-4 6q4-5 8 0t8 0'); g.restore(); } }
  if (wide) { const cx = W - 92, cy = H - 88; g.save(); g.translate(cx, cy); g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.stroke(); for (let q = 0; q < 8; q++) { g.save(); g.rotate(q * Math.PI / 4); const l = q % 2 ? 26 : 46; g.fillStyle = q === 0 ? '#d62839' : '#fff'; g.beginPath(); g.moveTo(0, -l); g.lineTo(7, -9); g.lineTo(0, 0); g.fill(); g.fillStyle = q === 0 ? '#8f1522' : '#9db8d4'; g.beginPath(); g.moveTo(0, -l); g.lineTo(-7, -9); g.lineTo(0, 0); g.fill(); g.restore(); } g.fillStyle = '#fff'; g.font = '600 15px Literata,Georgia,serif'; g.textAlign = 'center'; g.fillText('N', 0, -51); g.restore(); }
  for (const id of ids) { const e = $('at-' + id); e.style.left = spots[id][0] + 'px'; e.style.top = spots[id][1] + 'px'; }
  names.forEach(n => { const own = ids.filter(id => PLATES[id][0] === n).map(id => spots[id]), e = $('isle-' + n), x = own.reduce((s, p) => s + p[0], 0) / own.length, y = Math.min(...own.map(p => p[1])); e.style.left = x - (wide && n === 'whole' ? 60 * k : 0) + 'px'; e.style.top = Math.max(16, y - (wide ? 72 * k : 68)) + 'px'; });
  EMAPI.map = { W, H, wide, night, spots, wet: (x, y) => wet(x, y) }; EMAPI.onMap?.();
  routes(null, W, H);
}
function routes(hot, W = $('map').clientWidth, H = $('map').clientHeight) {
  const s = $('routes'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); const P = LINKS.map(([a, b]) => { const [x, y] = spots[a], [u, v] = spots[b], mx = (x + u) / 2, my = (y + v) / 2, bend = 0.16; const cx = mx - (v - y) * bend, cy = my + (u - x) * bend; let run = [], best = []; for (let k = 0; k <= 80; k++) { const t = k / 80, s = 1 - t, p = [s * s * x + 2 * s * t * cx + t * t * u, s * s * y + 2 * s * t * cy + t * t * v]; if (wet(...p)) { run.push(p); if (run.length > best.length) best = run; } else run = []; } return [a, b, `M${x} ${y}Q${cx} ${cy} ${u} ${v}`, best]; }); const far = p => p.length ? Math.hypot(p.at(-1)[0] - p[0][0], p.at(-1)[1] - p[0][1]) : 0, sea = P.map(p => p[3]).filter(p => far(p) > 70).sort((a, b) => far(b) - far(a)).slice(0, 6);
  s.innerHTML = P.map(([a, b, d], i) => `<path id="rt${i}" d="${d}" class="${hot ? (a === hot || b === hot ? 'hot' : 'dim') : ''}"/>`).join('') + (still || hot ? '' : sea.map((n, i) => `<g><path d="M-9 0H9L6 6H-6Z" fill="#c1121f"/><path d="M-1-12V-1H-8Z M1-9V-1H7Z" fill="#fff"/><animateMotion dur="${Math.round(far(n) / 9)}s" begin="-${i * 7}s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="linear" path="M${n.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}"/></g>`).join(''));
}
$('places').innerHTML = Object.entries(FIELDS).map(([k, [n]]) => `<span class="isle" id="isle-${k}">${n}</span>`).join('') + ids.map(id => { const [, n, , , icon] = PLATES[id]; return `<a class="place" id="at-${id}" href="#${id}"><svg viewBox="0 0 40 40" aria-hidden="true">${icon}</svg><span>${n}</span></a>`; }).join('');
const art = (id, c) => typeof ART === 'undefined' ? '' : ART.svg('at-' + id, c), pic = id => `pics/${id}-${rgb('--bg')[0] < 100 ? 'd' : 'l'}.webp`, tint = id => `--f:${FIELDS[PLATES[id][0]][1]}`, card = (id, why) => `<a class="card" data-go="${id}" href="#${id}" style="${tint(id)}">${art(id) ? `<div class="th pt">${art(id)}</div>` : `<img src="${pic(id)}" data-pic="${id}" alt="" loading="lazy" width="640" height="400">`}<span><b>${PLATES[id][1]}</b>${why || q(id)}</span></a>`;
const peek = id => { routes(id); const e = $('peek'), [x, y] = spots[id], W = $('map').clientWidth, H = $('map').clientHeight; e.style.cssText = tint(id); e.querySelector('img').src = pic(id); e.querySelector('span').textContent = q(id); e.hidden = false; e.style.left = (x + 60 + 270 < W ? x + 60 : x - 60 - 270) + 'px'; e.style.top = Math.max(10, Math.min(H - e.offsetHeight - 16, y - 90)) + 'px'; }, unpeek = () => { $('peek').hidden = true; routes(null); };
$('places').addEventListener('pointerover', e => { const a = e.target.closest('.place'); if (a && e.pointerType === 'mouse') peek(a.id.slice(3)); }); $('places').addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && e.target.closest('.place')) unpeek(); });
$('places').addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) peek(e.target.id.slice(3)); }); $('places').addEventListener('focusout', unpeek);
$('index').innerHTML = ids.map(id => card(id)).join('') + '<a class="card test" href="#recap">' + art('recap') + '<div><b>Test yourself</b><span>21 headlines. Which idea is behind each one?</span></div></a>';
redraws.push(() => document.querySelectorAll('[data-pic]').forEach(e => { const u = pic(e.dataset.pic); if (e.getAttribute('src') !== u) e.src = u; }));
ids.forEach(id => $(id).style.setProperty('--f', FIELDS[PLATES[id][0]][1])); ids.forEach(id => $(id).querySelector('.band .in').insertAdjacentHTML('beforeend', art(id, 'live') || `<svg viewBox="0 0 40 40" aria-hidden="true">${PLATES[id][4]}</svg>`));

/* the page of ideas: each one with its place's picture */
$('recap').querySelector('.band .in').insertAdjacentHTML('beforeend', art('recap', 'live'));
'cities prices beach trade fishing trust growth losses tomorrow herd eggs galton ruin neighbours cascade yard households contagion debt chaos inflation traffic auction voting matching lemons smoke lending web'.split(' ').forEach((id, i) => { const li = $('recap').querySelectorAll('ol>li')[i], h = li.querySelector('h3'); li.style.cssText = tint(id); h.innerHTML = `<a href="#${id}">${h.innerHTML}</a>`; li.insertAdjacentHTML('afterbegin', `<div class="th pt">${art(id)}</div>`); });
$('recap').querySelector('[data-news]').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); $('news').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

/* ---------------------------------------------------------------- One plate at a time */
let now = ''; const ARROW = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9H15M9 3l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
function show(id, top = true) {
  if (!sections.some(s => s.id === id)) id = 'home'; if (id === now) return; now = id; dispatchEvent(new CustomEvent('open-view', { detail: id })); sections.forEach(s => { s.hidden = s.id !== id; }); const P = PLATES[id], bar = $('bar');
  bar.hidden = id === 'home'; $('on').hidden = !P; bar.style.setProperty('--f', P ? FIELDS[P[0]][1] : id === 'recap' ? '#ffd76e' : '#fff');
  const C = P || id === 'home' || id === 'recap' ? null : COURSE.open(id);
  if (P) {
    const mates = ids.filter(i => PLATES[i][0] === P[0]), next = ids[(ids.indexOf(id) + 1) % ids.length], near = LINKS.filter(l => l[0] === id || l[1] === id).map(l => [l[0] === id ? l[1] : l[0], l[2]]);
    $('tabs').innerHTML = `<b>${FIELDS[P[0]][0]}</b>` + mates.map(i => `<a href="#${i}"${i === id ? ' aria-current="page"' : ''}>${PLATES[i][1]}</a>`).join('');
    const why = near.find(n => n[0] === next), stops = [[next, why?.[1]], ...near.filter(n => n[0] !== next)];
    $('on').innerHTML = `<div class="in"><h2>Sail on from here</h2><div class="routes">${stops.map(([i, w]) => card(i, w)).join('')}</div></div>`; const deep = COURSE.all.filter(l => l.see?.includes(id)).map(l => [l.see.indexOf(id) - 3 * new RegExp(id.slice(0, 4), 'i').test(l.name + l.title + l.blurb), l]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, 6); if (deep.length) $('on').querySelector('.in').insertAdjacentHTML('beforeend', `<h2 style="margin-top:28px">Study it at a higher level</h2><div class="les n4" style="margin-top:18px">${deep.slice(0, 4).map(l => COURSE.card(l)).join('')}</div>`); $('next').hidden = false; $('next').href = '#' + next; $('next').innerHTML = `<span>Next: ${PLATES[next][1]}</span><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9H15M9 3l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`; $('next').setAttribute('aria-label', 'Next: ' + PLATES[next][1]);
    const cur = $('tabs').querySelector('[aria-current]'); $('tabs').scrollLeft = cur.offsetLeft - $('tabs').offsetLeft - $('tabs').clientWidth / 2 + cur.offsetWidth / 2;
  } else if (C) {
    bar.style.setProperty('--f', C.f); $('tabs').innerHTML = C.tabs; $('next').hidden = !C.next; if (C.next) { $('next').href = C.next[0]; $('next').innerHTML = `<span>${C.next[1]}</span>` + ARROW; }
    const see = (C.see || []).filter(i => PLATES[i]); $('on').hidden = !see.length && !C.onward; if (see.length || C.onward) $('on').innerHTML = `<div class="in">${C.onward || ''}${see.length ? '<h2>See it on the map</h2>' : ''}<div class="routes">${see.map(i => card(i)).join('')}</div></div>`;
    const cur = $('tabs').querySelector('[aria-current]'); $('tabs').scrollLeft = cur ? cur.offsetLeft - $('tabs').offsetLeft - $('tabs').clientWidth / 2 + cur.offsetWidth / 2 : 0;
  } else { $('tabs').innerHTML = '<b>Test yourself</b>'; $('next').hidden = true; }
  if (top) scrollTo(0, 0); if (id === 'home') { lay(); mark(); } requestAnimationFrame(() => { dispatchEvent(new Event('resize')); redraws.forEach(f => { try { f(); } catch {} }); });
}
const mark = EMAPI.mark = () => { read(); const n = ids.filter(i => i in done).length; ids.forEach(i => $('at-' + i).classList.toggle('done', i in done)); document.querySelectorAll('#index [data-go]').forEach(a => a.classList.toggle('done', a.getAttribute('href').slice(1) in done)); $('been').textContent = n ? `${n} of ${ids.length} places visited` : `${ids.length} places to visit`; };
const from = () => { let h = ''; try { h = location.hash.slice(1); } catch {} return h || 'home'; };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const id = a.getAttribute('href').slice(1), go = () => { show(id); try { history.pushState(null, '', '#' + id); } catch {} }, m = $('map');
  if (now !== 'home' || !a.matches('.place') || still) return go();
  if (m.dataset.fly) return; m.dataset.fly = 1; unpeek(); const [x, y] = spots[id]; m.style.transformOrigin = `${x}px ${y}px`; const f = m.animate([{ transform: 'scale(1)' }, { transform: 'scale(7)', opacity: 1, offset: 0.8 }, { transform: 'scale(9)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.6,0,.8,.4)' }); f.onfinish = f.oncancel = () => { delete m.dataset.fly; go(); }; });
addEventListener('popstate', () => show(from())); addEventListener('hashchange', () => show(from()));
addEventListener('resize', () => { if (now === 'home') lay(); }); redraws.push(() => { if (now === 'home') lay(); });
show(from(), false); mark();
}
