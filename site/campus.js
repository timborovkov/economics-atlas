/* The mainland: the illustrated front page of the higher level. One railway winds past sixteen landmarks, one for each course
   (MARKS), each on its own ground (FIELD). Rows hold 4 on wide screens, 3 or 4 on tablets, 2 on phones; short rows are shared out so that no stop is left alone.
   COURSE.campus(host, { tracks: [[id, name, colour, lessons, finished]], go(id) }) fills host; call it again to redraw. */
if (typeof document !== 'undefined') {
const calm = matchMedia('(prefers-reduced-motion:reduce)'), sys = matchMedia('(prefers-color-scheme:dark)');
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => '#' + rgbOf(a).map((v, i) => Math.round(v + (rgbOf(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), X = v => +v.toFixed(1), seq2 = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

/* ---------------------------------------------------------------- colours */
const DAY = { night: 0, I: '#10243c', W: '#ffffff', S: '#dfe8f0', R: '#d62839', B: '#1b75bc', G: '#ffd35c', win: '#a9cfe9', dim: '#a9cfe9', leaf: '#3f8f5b', leaf2: '#7cb86a', stone: '#efe3c8', sky: ['#a9d6f0', '#c4e4f4', '#e2f2f6'], far: ['#a3c9de', '#86b4cf'], snow: '#ffffff', cloud: '#ffffff', sea: ['#1f6fb3', '#125a9b', '#0d4b85'], sand: '#fff3d2', foam: '#ffffff', text: '#10243c' };
const NIGHT = { night: 1, I: '#050f20', W: '#8294b8', S: '#64769c', R: '#a52a40', B: '#24619f', G: '#ffd35c', win: '#ffd866', dim: '#2b3d61', leaf: '#1d4a4b', leaf2: '#2c5f55', stone: '#8d8a8c', sky: ['#071327', '#0b1d3a', '#12294c'], far: ['#1b3860', '#152e52'], snow: '#6c88b4', cloud: '#22406b', sea: ['#0f3560', '#0a2848', '#071d38'], sand: '#a39c86', foam: '#7f9cc4', text: '#fdf3d9' };
const dusk = (col, k) => { const v = rgbOf(col).map((u, i) => u * k * [0.92, 1, 1.28][i] + [2, 6, 20][i]), m = (v[0] + v[1] + v[2]) / 3; return '#' + v.map(u => Math.round(clamp(m + (u - m) * 1.18, 0, 255)).toString(16).padStart(2, '0')).join(''); };
const paletteOf = (T, col) => { const f = T.night ? dusk(col, 0.4) : col; return { ...T, f, pale: mix(f, T.night ? '#8294b8' : '#ffffff', 0.55), soft: mix(f, T.night ? '#a9b8d8' : '#ffffff', 0.26), deep: T.night ? dusk(col, 0.56) : mix(col, '#10243c', 0.24), line: mix(f, T.night ? '#050f20' : '#10243c', T.night ? 0.42 : 0.2), rim: mix(f, T.night ? '#cfdcf5' : '#ffffff', T.night ? 0.3 : 0.55), bright: T.night ? dusk(col, 0.7) : col }; };

/* ---------------------------------------------------------------- pens: k = ink outline, F = flat, L = line only */
const P = (d, f = 'none') => `<path class="ck" d="${d}" fill="${f}"/>`, F = (d, f) => `<path d="${d}" fill="${f}"/>`, O = (x, y, r, f = 'none') => `<circle class="ck" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, B = (x, y, w, h, f = 'none') => `<rect class="ck" x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`, Q = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`, at = (x, y, s, inner) => `<g transform="translate(${X(x)} ${X(y)}) scale(${s})">${inner}</g>`;
const panes = (c, x, y, cols, rows, dx, dy, w, h, seed = 1) => { const r = dice(seed * 97); return seq(rows, j => seq(cols, i => Q(X(x + i * dx), X(y + j * dy), w, h, c.night ? (r() < 0.66 ? c.win : c.dim) : c.win))); };
const smoke = (x, y, s = 1, n = 4) => `<g transform="translate(${x} ${y}) scale(${s})">${seq(n, i => `<circle class="puff" cx="0" cy="0" r="6" style="animation-delay:-${(i * 6 / n).toFixed(2)}s"/>`)}</g>`;
const awning = (c, x, w, y, h, n, a, b) => { const s = w / n; return seq(n, i => P(`M${X(x - w / 2 + i * s + 3 - i / n * 6)} ${y}L${X(x - w / 2 + i * s)} ${y + h}a${X(s / 2)} ${X(s / 2.4)} 0 0 0 ${X(s)} 0L${X(x - w / 2 + (i + 1) * s + 3 - (i + 1) / n * 6)} ${y}Z`, i % 2 ? b : a)); };
const heart = (x, y, s, f) => P(`M${x} ${y + s}C${x - s * 1.9} ${y - s * 0.2} ${x - s} ${y - s * 1.3} ${x} ${y - s * 0.4}C${x + s} ${y - s * 1.3} ${x + s * 1.9} ${y - s * 0.2} ${x} ${y + s}Z`, f);
const coins = (x, y, n, f, w = 11) => seq(n, i => P(`M${x - w} ${y - 3 - i * 6}v-4a${w} 3.400 0 0 1 ${2 * w} 0v4a${w} 3.400 0 0 1-${2 * w} 0Z`, f)) + P(`M${x - w} ${y - 7 - (n - 1) * 6}a${w} 3.400 0 0 0 ${2 * w} 0`);
const person = (x, y, h, f, c) => P(`M${X(x - h * 0.2)} ${y}L${X(x - h * 0.17)} ${X(y - h * 0.6)}a${X(h * 0.17)} ${X(h * 0.14)} 0 0 1 ${X(h * 0.34)} 0L${X(x + h * 0.2)} ${y}Z`, f) + O(X(x), X(y - h * 0.84), X(h * 0.14), c.stone);
const cog = (x, y, r, f, g, n = 8) => { let d = ''; for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) / (n * 4) * Math.PI * 2, R = i % 4 < 2 ? r : r * 0.76; d += `${i ? 'L' : 'M'}${X(x + Math.cos(a) * R)} ${X(y + Math.sin(a) * R)}`; } return P(d + 'Z', f) + O(x, y, X(r * 0.3), g); };

/* ---------------------------------------------------------------- the sixteen landmarks: feet at y = 0, about 170 wide and 118 tall */
const MARKS = {
  maths: c => { const ticks = seq(7, i => { const a = Math.PI * (i / 6), co = Math.cos(a), si = Math.sin(a); return `M${X(-55 + co * 30)} ${X(-si * 30)}L${X(-55 + co * 24.500)} ${X(-si * 24.500)}`; });
    return P('M-85 0a30 30 0 0 1 60 0Z', c.W) + P(ticks) + P('M-70 0a15 15 0 0 1 30 0Z', c.win) + P('M-55-15V0')
      + P('M30 0V-72L88 0Z', c.B) + P('M41-11V-41L66-11Z', c.night ? c.win : c.f) + P('M36.500-64l-4 0M44-54.500l-5 0M52-44.500l3-4M60-34.500l3-4M68-24.500l3-4M76-14.500l3-4')
      + P('M-4-92L-31-8L-29 0L-23-5L5-86Z', c.W) + P('M4-92L31-8L29 0L23-5L-5-86Z', c.R) + P('M-18.500-44Q0-34 18.500-44') + O(0, -44 + 5, 3, c.G) + P('M-3-100V-114H3V-100Z', c.I) + O(0, -93, 9, c.W) + O(0, -93, 3, c.R); },
  micro: c => { const fruit = (x, y, f) => O(x, y, 4, f);
    return P('M-3 0V-102H3V0Z', c.W) + P('M-13 0V-7H13V0Z', c.W) + '<g class="sway">' + P('M-50-92L50-100L50-104L-50-96Z', c.R) + P('M-48-94L-66-68M-48-94L-30-68M48-102L30-76M48-102L66-76') + P('M-70-68H-26a22 13 0 0 1-44 0Z', c.W) + P('M26-76H70a22 13 0 0 1-44 0Z', c.W) + O(-54, -74, 6, c.R) + O(-42, -74, 6, c.R) + O(-48, -83, 6, c.R) + P('M-48-89q1-4 5-4') + coins(48, -76, 2, c.G, 12) + '</g>' + O(0, -106, 6, c.G)
      + B(-82, -34, 58, 34, c.W) + Q(-76, -20, 24, 11, c.win) + P('M-76-20h24v11h-24Z') + P('M-44 0V-20H-31V0', c.R) + awning(c, -53, 68, -40, 10, 6, c.R, c.W)
      + P('M24-34V0M82-34V0') + B(20, -14, 66, 14, c.stone) + [28, 36, 44].map(x => fruit(x, -18, c.R)).join('') + [55, 63, 71, 79].map(x => fruit(x, -18, c.leaf2)).join('') + [32, 40].map(x => fruit(x, -24, c.R)).join('') + P('M20-7H86') + awning(c, 53, 70, -44, 10, 6, c.B, c.W); },
  macro: c => B(-86, -44, 25, 44, c.W) + panes(c, -81, -38, 2, 4, 9, 9, 6, 5, 1) + B(-61, -66, 25, 66, c.R) + panes(c, -56, -60, 2, 6, 9, 9.500, 6, 5, 2)
      + P('M-22-78V-90') + B(-36, -78, 28, 78, c.W) + panes(c, -31, -72, 3, 7, 7.500, 10, 5, 6, 3) + P('M9-108V-120') + P('M-8 0V-94L-3-94V-108H21V-94H26V0Z', c.B) + panes(c, -2, -88, 3, 8, 8, 10.500, 5, 6, 4) + Q(1, -103, 4, 5, c.win) + Q(9, -103, 4, 5, c.win) + Q(15, -103, 3, 5, c.win)
      + P('M63-46V-100M69-46V-100M63-100L69-88L63-76L69-64L63-52') + P('M34-100H92M66-100V-112L38-100M66-112L88-100') + B(80, -100, 10, 8, c.R) + P('M42-100V-84') + '<g class="hook">' + B(35, -84, 14, 7, c.G) + '</g>' + B(26, -36, 28, 36, c.W) + panes(c, 31, -30, 3, 3, 7, 10, 5, 6, 5) + B(54, -52, 28, 52, c.pale) + P('M54-39H82M54-26H82M54-13H82M63-52V0M73-52V0'),
  metrics: c => { const hs = [9, 19, 37, 61, 76, 61, 37, 19, 9], bell = x => -8 - 84 * Math.exp(-((x / 31) ** 2)); let d = ''; for (let x = -76; x <= 76; x += 4) d += `${d ? 'L' : 'M'}${x} ${X(bell(x))}`;
    const col = [c.W, c.B, c.W, c.B, c.R, c.B, c.W, c.B, c.W], pt = [[-64, -26], [-44, -56], [-31, -76], [-13, -103], [17, -101], [33, -70], [45, -50], [63, -25]];
    return `<path class="ck" d="${d}" fill="none" stroke-width="3" stroke-dasharray="none"/>` + hs.map((h, i) => B(-58.500 + i * 13, -h, 13, h, col[i]) + (h > 15 ? panes(c, -55 + i * 13, -h + 5, 1, Math.floor((h - 6) / 10), 0, 10, 6, 5, i + 9) : '')).join('') + pt.map(([x, y], i) => O(x, y, 3.400, i % 3 === 1 ? c.R : c.W)).join('')
      + at(74, 0, 1, P('M-13-20L0-26L13-20V-6L0 0L-13-6Z', c.W) + P('M-13-20L0-14L13-20M0-14V0') + `<g fill="${c.I}"><ellipse cx="0" cy="-20" rx="2.600" ry="1.500"/><circle cx="-8.500" cy="-13.500" r="1.500"/><circle cx="-4.500" cy="-6.500" r="1.500"/><circle cx="4" cy="-10" r="1.500"/><circle cx="9.500" cy="-7.500" r="1.500"/><circle cx="6.800" cy="-9" r="1.300"/></g>`)
      + at(-76, 0, 1, P('M-5 0L3-20', c.R) + P('M-7 0L-2 1L6-17L1-20Z', c.R) + O(6, -28, 11, c.night ? c.win : c.S) + P('M0-31a7 7 0 0 1 5-4')); },
  finance: c => P('M0-106V-120') + P('M-24 0V-86H-17V-98H-9V-107H9V-98H17V-86H24V0Z', c.W) + seq(4, i => { const x = -17 + i * 9.500; return seq(6, j => Q(x, -80 + j * 11, 6, 8, c.night ? ((i * 3 + j * 5) % 4 ? c.win : c.dim) : c.win)); }) + P('M-10 0V-13H10V0', c.R) + P('M0 0V-13')
      + P('M-76 0V-18M-40 0V-18') + B(-88, -62, 60, 44, c.I) + [[-55, 1, 16], [-43, 0, 11], [-31, 1, 19]].map(([y, up, a], i) => `<path d="M-82 ${y + 3}h${a}" stroke="${c.night ? '#fff' : '#fff'}" stroke-width="3" stroke-linecap="round"/><path class="${i === 1 ? 'blink' : ''}" d="${up ? `M-46 ${y + 6}l5-8l5 8Z` : `M-46 ${y - 1}l5 8l5-8Z`}" fill="${up ? '#8fd0ff' : '#ff8d98'}"/>`).join('')
      + [[36, 12, 24, 1], [49, 24, 18, 0], [62, 22, 34, 1], [75, 44, 30, 1]].map(([x, y, h, up]) => P(`M${x} ${-y + 7}V${-y - h - 8}`) + B(x - 5, -y - h, 10, h, up ? c.W : c.R)).join('') + coins(48, 0, 1, c.G) + coins(74, 0, 3, c.G) + coins(61, 1, 2, c.G),
  world: c => { const box = (x, y, f) => B(x, y, 17, 11, f) + P(`M${x + 5.500} ${y + 3}v5M${x + 11.500} ${y + 3}v5`), rows = [[c.R, c.W, c.B, c.G, c.R], [c.B, c.G, c.R, c.W], [c.W, c.B]];
    return P('M50 2V-100M76 2V-100M50-34L76-66M76-34L50-66') + P('M50-100L58-118L88-100M58-118L22-100') + P('M14-100H90V-93H14Z', c.R) + P('M25-93V-74M19-68L25-74L31-68') + '<g class="hook">' + box(16.500, -68, c.G) + '</g>' + P('M44 2H82V-5H44Z', c.stone)
      + '<g class="bob">' + rows.map((r, j) => r.map((f, i) => box(-50 + i * 17, -30 - j * 11, f)).join('')).join('') + P('M-76-19V-58H-54V-19', c.W) + panes(c, -72, -53, 2, 3, 9, 9, 6, 5, 3) + P('M-65-58V-72M-70-66H-60') + P('M-84-19H40L48-26L38 2H-76Z', c.I) + P('M-79-9H42') + `<path d="M-79-9H41" stroke="${c.R}" stroke-width="3"/>` + '</g>'; },
  public: c => B(-68, -40, 104, 40, c.W) + P('M-73-40L-65-52H33L41-40Z', c.R) + B(-30, -80, 28, 80, c.pale) + P('M-34-80L-16-104L2-80Z', c.R) + P('M-16-104V-114') + O(-16, -66, 9, c.night ? c.win : c.W) + P('M-16-72V-66L-12-63') + P('M-22 0V-17a6 6 0 0 1 12 0V0', c.B) + P('M-26-50H-6') + [-61, -49, 9, 21].map(x => Q(x, -31, 7, 12, c.win) + P(`M${x}-31h7v12h-7Z`)).join('') + Q(-20, -46, 3, 8, c.win) + Q(-13, -46, 3, 8, c.win)
      + at(56, 0, 1, P('M-34-5V-28Q-34-32-30-32H26Q31-32 32-25V-5Z', c.R) + seq(3, i => Q(-29 + i * 13, -27, 10, 10, c.win) + P(`M${-29 + i * 13}-27h10v10h-10Z`)) + Q(12, -27, 9, 22, c.win) + P('M12-5V-27H21V-5M24-27H31L32-17H24Z') + P('M-34-13H12') + O(-19, -4, 5, c.I) + O(14, -4, 5, c.I) + `<circle cx="-19" cy="-4" r="1.700" fill="${c.W}"/><circle cx="14" cy="-4" r="1.700" fill="${c.W}"/>`) + person(-80, 0, 24, c.B, c),
  behave: c => P('M-32 0V-9H30V0Z', c.W) + P('M-22-9C-20-20-26-28-34-38C-48-56-43-91-13-99C16-107 40-90 39-67C39-60 44-53 49-46C50-43 48-41 43-41L42-31C41-24 35-21 22-23L21-9Z', c.W) + heart(-14, -65, 12, c.R) + '<g transform="translate(17 -67)"><g class="slow">' + cog(0, 0, 13, c.B, c.W) + '</g></g>' + P('M30-59q3-2 6 0M35-34H42')
      + at(70, 0, 1, P('M-2 0V-74H2V0Z', c.stone) + P('M-6-70H18L25-63L18-56H-6Z', c.R) + P('M6-50H-16L-23-43L-16-36H6Z', c.B)) + at(-68, 0, 1, P('M-9 0L-6-5M9 0L6-5') + P('M-13-32a7 7 0 0 1 9-5ZM13-32a7 7 0 0 0-9-5Z', c.R) + O(0, -18, 15, c.night ? c.win : c.W) + P('M0-27V-18L7-14') + P('M0-33V-38M-4-38H4')),
  industry: c => P('M-74-44L-71-104H-61L-58-44Z', c.W) + P('M-71.500-92L-71-104H-61L-60.500-92Z', c.R) + P('M-48-44L-45.500-88H-36.500L-34-44Z', c.W) + P('M-46-78L-45.500-88H-36.500L-36-78Z', c.R)
      + P('M-86 0V-36L-62-56V-36L-38-56V-36L-14-56V0Z', c.R) + [-82, -58, -34].map(x => P(`M${x + 2}-36L${x + 16}-48V-36Z`, c.win)).join('') + [-78, -60].map(x => Q(x, -24, 11, 9, c.win) + P(`M${x}-24h11v9h-11Z`)).join('') + P('M-40 0V-24H-20V0', c.W) + P('M-40-16H-20M-40-8H-20')
      + P('M26-66V-80') + B(2, -66, 50, 66, c.B) + panes(c, 8, -60, 4, 4, 10.500, 11, 7, 7, 7) + P('M20 0V-14H34V0', c.W) + '<g transform="translate(27 -88)"><g class="slow">' + cog(0, 0, 15, c.G, c.W) + '</g></g>'
      + at(66, 0, 1, B(-16, -24, 24, 19, c.W) + P('M8-19H15L20-12V-5H8Z', c.R) + Q(11, -16, 4, 4, c.win) + O(-9, -4, 4, c.I) + O(13, -4, 4, c.I)) + smoke(-66, -108, 1.1) + smoke(-41, -92, 0.9),
  banks: c => P('M-84 0V-7H36V0ZM-78-7V-14H30V-7Z', c.pale) + B(-72, -60, 96, 46, c.dim) + [-70, -54, -3, 13].map(x => B(x, -60, 9, 46, c.W)).join('') + O(-24, -37, 21, c.S) + O(-24, -37, 14, c.W) + P('M-24-49V-25M-36-37H-12M-32.500-45.500L-15.500-28.500M-15.500-45.500L-32.500-28.500') + O(-24, -37, 4.500, c.R) + seq(8, i => { const a = i * Math.PI / 4 + 0.39; return `<circle cx="${X(-24 + Math.cos(a) * 17.500)}" cy="${X(-37 + Math.sin(a) * 17.500)}" r="1.300" fill="${c.I}"/>`; })
      + B(-78, -69, 108, 9, c.W) + P('M-80-69L-24-97L32-69Z', c.bright) + O(-24, -80, 6.500, c.G) + P('M14-69L9-76L14-80L10-86') + [[44, 27, c.R], [57, 30, c.W], [70, 25, c.B], [83, 29, c.R]].map(([x, h, f]) => person(x, 0, h, f, c)).join('') + coins(-58, -14, 0, c.G),
  green: c => { const mill = (x, h, s, d) => P(`M${x - 3.500} 0L${x - 1.500} ${-h}H${x + 1.500}L${x + 3.500} 0Z`, c.W) + `<g transform="translate(${x} ${-h}) scale(${s})"><g class="spin" style="animation-delay:-${d}s">${[8, 128, 248].map(a => `<g transform="rotate(${a})">${P('M0 0C-6-7-4-22 0-36C4-22 4-7 0 0Z', c.W)}</g>`).join('')}</g>${O(0, 0, 3.500, c.R)}</g>`;
    return mill(-46, 80, 1, 0) + mill(14, 62, 0.72, 2) + P('M58 0V-52') + P('M42-30a17 20 0 1 1 33 0a16 11 0 0 1-33 0Z', c.leaf) + P('M58-8V-36M58-22L66-30') + P('M78 0V-24') + P('M70-14a9 12 0 1 1 17 0a8 7 0 0 1-17 0Z', c.leaf2) + P('M78-4V-18')
      + B(14, -24, 36, 24, c.W) + P('M8-24L20-42H56L50-24Z', c.B) + P('M20-24L31-42M32-24L43-42M14-33H53') + P('M22 0V-14H31V0', c.R) + Q(37, -16, 8, 8, c.win) + P('M37-16h8v8h-8Z')
      + [-84, -58, -32].map(x => P(`M${x + 11}-6V0`) + P(`M${x}-4L${x + 7}-20H${x + 25}L${x + 18}-4Z`, c.B) + `<path d="M${x + 3.500}-12H${x + 21.500}M${x + 9}-4L${x + 16}-20" stroke="${c.night ? '#8fb4e6' : '#fff'}" stroke-width="1.500"/>`).join(''); },
  history: c => P('M-60 0L-50-62H-22L-12 0Z', c.W) + P('M-53-62Q-52-82-36-84Q-20-82-19-62Z', c.R) + P('M-43 0V-16a7 7 0 0 1 14 0V0', c.B) + Q(-40, -46, 8, 10, c.win) + P('M-40-46h8v10h-8Z') + P('M-57-20H-15') + '<g transform="translate(-36 -70)"><g class="spin long">' + [22, 112, 202, 292].map(a => `<g transform="rotate(${a})">${P('M0 0V-46')}${P('M0-10H11V-45H0Z', c.stone)}${P('M0-19H11M0-28H11M0-37H11')}</g>`).join('') + '</g>' + O(0, 0, 4, c.G) + '</g>'
      + P('M6 0V-6H88V0Z', c.stone) + [14, 34].map(x => B(x, -56, 10, 50, c.W) + P(`M${x + 5}-50V-12`) + B(x - 3, -61, 16, 5, c.W)).join('') + P('M6-61H54L50-71H8Z', c.stone) + P('M10-71L30-82L50-71Z', c.stone) + P('M56-6V-34L60-30L63-37L66-33V-6Z', c.W) + P('M61-28V-12') + P('M74-6a7 7 0 0 1 14 0Z', c.W),
  cities: c => { /* narrow houses packed along a street, taller blocks behind, a tram in front */
    const home = (x, w, h, f, top, roof, s) => { const m = x + w / 2, y = -h, b = x + w; return P([`M${x - 1.500} ${y}L${m} ${y - 13}L${b + 1.500} ${y}Z`, `M${x} ${y}V${y - 5}H${x + 4}V${y - 10}H${x + 7.500}V${y - 14}H${b - 7.500}V${y - 10}H${b - 4}V${y - 5}H${b}V${y}Z`, `M${x} ${y}C${x + 6} ${y - 2} ${x + 3} ${y - 13} ${m} ${y - 14}C${b - 3} ${y - 13} ${b - 6} ${y - 2} ${b} ${y}Z`, `M${x} ${y}L${x + 3} ${y - 10}H${b - 3}L${b} ${y}Z`][top], roof) + B(x, y, w, h, f) + panes(c, x + (w - 11) / 2, y + 6, 2, Math.floor((h - 18) / 11), 7, 11, 4, 6, s) + `<circle cx="${m}" cy="${y - 6}" r="1.600" fill="${c.I}"/>`; };
    const block = (x, w, h, s) => B(x, -h, w, h, c.pale) + panes(c, x + 4, -h + 6, Math.floor((w - 4) / 7), 4, 7, 9, 4, 5, s);
    return block(-62, 24, 94, 3) + block(34, 24, 90, 4) + P('M-8-106V-100M8-106V-100') + block(-13, 26, 101, 5) + P('M-9-106H9V-116H-9Z', c.stone) + P('M-11-116L0-122L11-116Z', c.R) + P('M46-90V-103M41-99H51')
      + home(-86, 19, 46, c.W, 0, c.R, 11) + home(-67, 18, 62, c.R, 1, c.R, 12) + home(-49, 20, 52, c.W, 2, c.B, 13) + home(-29, 18, 72, c.stone, 0, c.R, 14) + home(-11, 20, 60, c.B, 1, c.B, 15) + home(9, 18, 74, c.W, 3, c.R, 16) + home(27, 20, 54, c.R, 2, c.R, 17) + home(47, 19, 66, c.W, 1, c.B, 18) + home(66, 19, 48, c.stone, 0, c.B, 19) + P('M-80 0V-10H-73V0M72 0V-10H79V0', c.B)
      + '<g class="roll">' + P('M-12-32L-4-38L4-32') + P('M-44-4V-27Q-44-32-38-32H38Q44-32 44-27V-4Z', c.G) + P('M-44-13H44V-4H-44Z', c.W) + [-39, -25, 4, 18, 32].map(x => Q(x, -27, x === 32 ? 8 : 10, 9, c.win) + P(`M${x}-27h${x === 32 ? 8 : 10}v9h-${x === 32 ? 8 : 10}Z`)).join('') + P('M-11-4V-28H0V-4M-5.500-28V-4', c.pale) + [-31, -21, 21, 31].map(x => O(x, -3, 3.500, c.I)).join('') + '</g>'; },
  politics: c => { const X0 = -14, col = x => B(x - 2.500, -41, 5, 30, c.W); /* a domed parliament, and the box that fills it */
    return P('M-88 0V-6H60V0ZM-82-6V-11H54V-6Z', c.pale) + P('M-72-50V-76M44-50V-76') + '<g transform="translate(-72 -76)"><g class="wag">' + P('M0 0H13L10 4L13 8H0Z', c.R) + '</g></g><g transform="translate(44 -76)"><g class="wag">' + P('M0 0H13L10 4L13 8H0Z', c.R) + '</g></g>'
      + B(-78, -44, 128, 33, c.W) + B(-81, -50, 134, 6, c.stone) + [-72, -60, -48, 14, 26, 38].map(x => Q(x, -36, 6, 9, c.win) + P(`M${x}-36h6v9h-6Z`) + Q(x, -22, 6, 7, c.win) + P(`M${x}-22h6v7h-6Z`)).join('')
      + B(X0 - 23, -74, 46, 24, c.W) + seq(6, i => Q(X0 - 19 + i * 7, -69, 4, 11, c.win) + P(`M${X0 - 19 + i * 7}-69h4v11h-4Z`)) + B(X0 - 26, -78, 52, 5, c.stone) + P(`M${X0 - 23}-78C${X0 - 23}-110 ${X0 + 23}-110 ${X0 + 23}-78Z`, c.B) + P(`M${X0 - 8}-78Q${X0 - 9}-95 ${X0 - 2}-102M${X0 + 8}-78Q${X0 + 9}-95 ${X0 + 2}-102`) + B(X0 - 4.500, -111, 9, 9, c.night ? c.win : c.W) + P(`M${X0 - 6.500}-111L${X0}-119L${X0 + 6.500}-111Z`, c.G)
      + B(X0 - 23, -41, 46, 30, c.dim) + P(`M${X0 - 5}-11V-30a5 5 0 0 1 10 0V-11`, c.R) + [-20, -10, 10, 20].map(v => col(X0 + v)).join('') + B(X0 - 25, -46, 50, 5, c.W) + P(`M${X0 - 27}-46L${X0}-62L${X0 + 27}-46Z`, c.bright) + O(X0, -51, 2.500, c.G)
      + '<g class="hook">' + `<g transform="translate(74 -40) rotate(-9)">${B(-10, -15, 20, 24, c.W)}${P('M-5-6L-1-2L6-11', 'none')}</g>` + '</g>' + B(58, -29, 32, 29, c.B) + B(55, -35, 38, 7, c.W) + P('M66-31.500H82') + F('M74-22l2.300 4.900 5.200.7-3.800 3.700.9 5.300-4.600-2.500-4.600 2.500.9-5.300-3.800-3.700 5.200-.7Z', c.G); },
  design: c => { const pair = (x, y) => O(x - 5, y - 6, 6, c.R) + B(x + 1, y - 12, 12, 12, c.B) + `<circle cx="${x + 1}" cy="${y - 6}" r="2.600" fill="${c.G}" class="ck"/>`; /* two hoppers feed one machine; out come pairs */
    return P('M-72 0V-6M-46 0V-6M46 0V-6M72 0V-6') + B(-24, -10, 48, 10, c.stone) + P('M-84-16H84a5 5 0 0 1 0 10H-84a5 5 0 0 1 0-10Z', c.I) + seq(11, i => `<circle cx="${-80 + i * 16}" cy="-11" r="2.200" fill="${c.W}"/>`) + '<g class="swell">' + pair(-76, -17) + pair(-50, -17) + pair(46, -17) + pair(70, -17) + '</g>'
      + [[-60, -103], [-49, -106], [-38, -103], [-54, -111], [-43, -113]].map(([x, y]) => O(x, y, 5.500, c.R)).join('') + [[33, -107, 6], [44, -110, -8], [55, -106, 12], [39, -117, -14], [50, -119, 5]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${B(x - 5, y - 5, 10, 10, c.B)}</g>`).join('')
      + P('M-54-84V-62Q-54-48-40-48H-28V-59H-39Q-43-59-43-63V-84Z', c.S) + P('M54-84V-62Q54-48 40-48H28V-59H39Q43-59 43-63V-84Z', c.S) + P('M-68-101H-29L-42-83H-55Z', c.W) + P('M68-101H29L42-83H55Z', c.W) + P('M-65-96H-33M65-96H33')
      + P('M0-84V-96') + O(0, -99, 4, c.night ? c.win : c.R) + P('M-22-73a22 13 0 0 1 44 0Z', c.G) + B(-30, -73, 60, 57, c.W) + P('M-30-73H30V-67H-30Z', c.R) + O(0, -42, 21, c.night ? c.win : c.win) + '<g transform="translate(-7 -46)"><g class="slow">' + cog(0, 0, 12, c.R, c.W) + '</g></g><g transform="translate(9 -34)"><g class="slow back">' + cog(0, 0, 9, c.G, c.W, 6) + '</g></g>' + O(0, -42, 21) + [[-25, -62], [25, -62], [-25, -21], [25, -21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.600" fill="${c.I}"/>`).join(''); },
  complexity: c => { /* a building made of linked balls, with a flock turning round it */
    const N = [[0, -20, 11], [-38, -38, 10], [38, -38, 10], [0, -61, 14], [-38, -83, 10], [38, -83, 10], [0, -105, 11]], tube = (a, b) => { const [x, y] = N[a], [u, v] = N[b], l = Math.hypot(u - x, v - y), p = -(v - y) / l * 2.6, q = (u - x) / l * 2.6; return P(`M${X(x + p)} ${X(y + q)}L${X(u + p)} ${X(v + q)}L${X(u - p)} ${X(v - q)}L${X(x - p)} ${X(y - q)}Z`, c.W); };
    const ball = (i, f) => { const [x, y, r] = N[i]; return (c.night ? `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="${c.win}" opacity=".2"/>` : '') + O(x, y, r, f) + P(`M${x - r + 1} ${y - 3}Q${x} ${y + 1} ${x + r - 1} ${y - 3}M${x - r + 1} ${y + 3}Q${x} ${y + 7} ${x + r - 1} ${y + 3}`) + `<g fill="${c.win}">${[-0.45, 0, 0.45].map(k => `<circle cx="${X(x + k * r)}" cy="${X(y + 2 - Math.abs(k) * 2)}" r="1.700"/>`).join('')}</g>`; };
    const flock = [[-74, -62, 2.6], [-80, -76, 2.8], [-68, -88, 3], [-76, -101, 3.2], [-56, -106, 3.4], [-60, -119, 3], [-36, -116, 3.4], [22, -122, 3], [38, -112, 3.4], [55, -120, 3], [62, -104, 3.4], [79, -106, 3], [70, -88, 3], [84, -80, 2.8], [74, -66, 2.6]].map(([x, y, s]) => `M${X(x - 2 * s)} ${X(y - s)}Q${X(x - s)} ${X(y - s * 1.8)} ${x} ${y}Q${X(x + s)} ${X(y - s * 1.8)} ${X(x + 2 * s)} ${X(y - s)}`).join('');
    const near = [[-74, -9], [-58, -22], [66, -20], [80, -8]], lk = P('M-74-9L-58-22L-38-38M66-20L80-8M66-20L38-38M-74-9L-52-5M80-8L56-5');
    return `<g class="sw2">${P(flock)}</g>` + lk + P('M-38-38L-50 0H-44L-34-38ZM38-38L50 0H44L34-38Z', c.pale) + P('M-30 0V-5H30V0Z', c.stone) + P('M-20-5Q-18-14 0-14T20-5Z', c.B) + [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [3, 6], [4, 6], [5, 6]].map(e => tube(...e)).join('')
      + [c.B, c.W, c.R, c.G, c.R, c.B, c.W].map((f, i) => ball(i, f)).join('') + near.map(([x, y], i) => (c.night ? `<circle class="tw" cx="${x}" cy="${y}" r="9" fill="${c.win}" opacity=".3"/>` : '') + O(x, y, 4.500, i % 2 ? c.W : c.G)).join('') + O(-52, -5, 4, c.R) + O(56, -5, 4, c.B); },
};

/* ---------------------------------------------------------------- things that grow and stand about: [width, height, draw(c)] */
const round = (h, r, f) => c => P(`M0 0V${-h + r}`) + P(`M${-r} ${-h + r}a${r} ${r * 1.08} 0 1 1 ${2 * r} 0a${r} ${r * 0.8} 0 0 1 ${-2 * r} 0Z`, f ? c[f] : c.leaf) + P(`M0 0V${-h + r * 1.2}M0 ${-h * 0.42}L${r * 0.42} ${-h * 0.42 - r * 0.4}`);
const poplar = h => c => P('M0 0V-7') + P(`M0 ${-h}C8 ${-h * 0.72} 9 ${-h * 0.35} 5-7H-5C-9 ${-h * 0.35}-8 ${-h * 0.72} 0 ${-h}Z`, c.leaf) + P(`M0-7V${-h * 0.55}`);
const pine = h => c => P('M0 0V-9') + [0, 1, 2].map(i => P(`M${-10 + i * 2.200} ${X(-7 - i * h * 0.24)}L0 ${X(-7 - i * h * 0.24 - h * 0.4)}L${10 - i * 2.200} ${X(-7 - i * h * 0.24)}Z`, c.leaf)).join('');
const cottage = f => c => P('M6-24V-32H11V-20', c.W) + P('M-15 0V-15H15V0Z', c.W) + P('M-19-14L-13-27H13L19-14Z', c[f]) + P('M-9 0V-9H-3V0', c.B) + Q(3, -10, 7, 6, c.win) + P('M3-10h7v6h-7Z') + (c.night ? `<ellipse cx="6" cy="2" rx="10" ry="2.400" fill="${c.win}" opacity=".28"/>` : '');
const chapel = c => P('M-4 0V-14H16V0Z', c.W) + P('M-4-14L0-22H14L18-14Z', c.B) + B(-12, -26, 9, 26, c.W) + P('M-14-26L-7.500-42L-1-26Z', c.R) + Q(-9.500, -21, 4, 5, c.win) + Q(4, -10, 4, 6, c.win) + Q(10, -10, 4, 6, c.win);
const barn = c => P('M-14 0V-14L-9-22H9L14-14V0Z', c.R) + P('M-6 0V-11H6V0M-6 0L6-11M6 0L-6-11') + Q(-3, -18, 6, 4, c.win);
const hay = c => P('M-8 0C-11-9-4-15 0-15S11-9 8 0Z', c.G) + P('M-3-3Q-3-9-1-11M4-3Q4-7 2-10');
const sheep = c => P('M-4 0V-4M4 0V-4') + P('M-8-6a4 4 0 0 1 3-6a5 4 0 0 1 9 0a4 4 0 0 1 2 7a7 4 0 0 1-14-1Z', c.night ? '#aab6cf' : '#fff') + P('M7-10a3 3.500 0 0 1 5 1l-1 3h-4Z', c.I);
const fence = c => P(seq(4, i => `M${(i - 1.5) * 9} 0V-9`) + 'M-17-6H17');
const lampp = c => P('M0 0V-24M-3 0H3') + (c.night ? `<circle cx="0" cy="-27" r="10" fill="${c.win}" opacity=".2"/><ellipse cx="0" cy="1" rx="13" ry="3.500" fill="${c.win}" opacity=".3"/>` : '') + O(0, -27, 4, c.night ? c.win : c.W);
const TREES = [[18, 30, round(30, 9)], [15, 24, round(24, 8, 'leaf2')], [14, 38, poplar(38)], [20, 34, pine(34)], [18, 27, pine(27)], [24, 38, round(38, 12)]], THINGS = [[40, 33, cottage('R')], [40, 33, cottage('B')], [34, 42, chapel], [30, 23, barn], [18, 16, hay], [24, 13, sheep], [24, 13, sheep], [38, 10, fence]];

/* ---------------------------------------------------------------- the ground of each county, as thin drawing: box is [x0, top, x1, bottom] */
const FIELD = {
  maths: ([a, t, b, e]) => { let d = ''; for (let x = a - 200; x < b; x += 19) d += `M${x + 120} ${t}Q${x + 90} ${(t + e) / 2} ${x} ${e}`; for (let y = t + 12; y < e; y += 17) d += `M${a} ${y + 16}Q${(a + b) / 2} ${y - 14} ${b} ${y + 16}`; return d; },
  micro: ([a, t, b, e]) => { let d = ''; const m = (a + b) / 2; for (let i = -12; i <= 12; i++) d += `M${m + i * 13} ${t}Q${m + i * 17} ${(t + e) / 2} ${m + i * 26} ${e}`; return d; },
  macro: ([a, t, b, e]) => { let d = ''; for (let y = t + 14, k = 0; y < e; y += 15, k++) { d += `M${a} ${y}H${b}`; for (let x = a + (k % 2) * 17; x < b; x += 34) d += `M${x} ${y}v15`; } return d; },
  metrics: ([a, t, b, e], r) => { let d = ''; for (let i = 0; i < (b - a) * (e - t) / 230; i++) d += `M${X(a + r() * (b - a))} ${X(t + r() * (e - t))}h.1`; return ['dots', d]; },
  finance: ([a, t, b, e], r) => { let d = ''; for (let y = t + 26; y < e + 30; y += 17) { let v = y + 14; d += `M${a} ${v}`; for (let x = a, i = 0; x < b; x += 15, i++) { v += [-9, 4, -7, 6, -8, 5, 3][(i + (y | 0)) % 7]; v = clamp(v, y - 24, y + 14); d += `L${x + 15} ${v}`; } } return d; },
  world: ([a, t, b, e]) => { let d = ''; for (let y = t + 13, k = 0; y < e; y += 14, k++) for (let x = a + (k % 3) * 21; x < b; x += 62) d += `M${x} ${y}q4.500-4 9 0t9 0 9 0`; return ['wave', d]; },
  public: ([a, t, b, e]) => { let d = ''; for (let i = 0; i < 9; i++) d += `M${a} ${t + 20 + i * 26}Q${(a + b) / 2} ${t - 6 + i * 26} ${b} ${t + 24 + i * 26}`; return ['dash', d]; },
  behave: ([a, t, b, e]) => { let d = ''; const m = (a + b) / 2; for (let i = 1; i < 12; i++) d += `M${m - i * 24} ${t + 70}a${i * 24} ${i * 13} 0 0 1 ${i * 48} 0a${i * 24} ${i * 13} 0 0 1 ${-i * 48} 0`; return d; },
  industry: ([a, t, b, e]) => { let d = ''; for (let x = a - 200; x < b + 200; x += 15) d += `M${x} ${e}L${x + 120} ${t}`; return d; },
  banks: ([a, t, b, e]) => { let d = ''; for (let i = 0; i < 12; i++) d += `M${a} ${t + 24 + i * 13}Q${a + (b - a) * 0.25} ${t + i * 13} ${(a + b) / 2} ${t + 16 + i * 13}T${b} ${t + 14 + i * 13}`; return d; },
  green: ([a, t, b, e], r) => { let d = ''; for (let i = 0; i < (b - a) * (e - t) / 420; i++) { const x = X(a + r() * (b - a)), y = X(t + r() * (e - t)); d += `M${x} ${y}l-3-5M${x} ${y}v-7M${x} ${y}l3-5`; } return d; },
  history: ([a, t, b, e]) => { let d = ''; for (let i = 0; i < 26; i++) d += `M${a + i * 22 - 150} ${t}Q${a + i * 22 - 60} ${(t + e) / 2} ${a + i * 22 - 90} ${e}`; return d; },
  cities: ([a, t, b, e]) => { let d = ''; for (let y = t + 24, j = 0; y < e + 12; y += 20, j++) for (let x = a - 24 + (j * 17) % 29, i = j; x < b; i++) { const n = [3, 2, 4, 1][i % 4]; for (let k = 0; k < n; k++) { const h = [7, 10, 6][(i + k) % 3]; d += `M${x} ${y}v${-h}l5-5l5 5v${h}`; x += 10; } d += `h${-10 * n}`; x += i % 3 ? 9 : 20; } return d; },
  politics: ([a, t, b, e]) => { let d = ''; const m = (a + b) / 2; for (let k = 0; k < 16; k++) { const R = 46 + k * 15, n = Math.round(R * Math.PI / 13); for (let i = 0; i <= n; i++) { const g = Math.PI * i / n; if (Math.abs(g - Math.PI / 2) < 7 / R || Math.abs(g - Math.PI * 0.27) < 7 / R || Math.abs(g - Math.PI * 0.73) < 7 / R) continue; d += `M${X(m + Math.cos(g) * R * 1.25)} ${X(t + 30 + Math.sin(g) * R * 0.8)}h.1`; } } return ['dots', d]; },
  design: ([a, t, b, e]) => { let d = ''; const s = 32, knob = [6, -6]; for (let y = t + 20, j = 0; y < e; y += s, j++) { d += `M${a} ${y}`; for (let x = a, i = 0; x < b; x += s, i++) { const k = knob[(i * 3 + j * 5 + (i * j)) % 2]; d += `h12c-4 ${-k} -3 ${-1.5 * k} 4 ${-1.5 * k}s8 ${0.5 * k} 4 ${1.5 * k}h12`; } } for (let x = a + 16, i = 0; x < b; x += s, i++) { d += `M${x} ${t - 12}`; for (let y = t - 12, j = 0; y < e; y += s, j++) { const k = knob[(i + j * 3 + (i >> 1)) % 2]; d += `v12c${-k}-4 ${-1.5 * k}-3 ${-1.5 * k} 4s${0.5 * k} 8 ${1.5 * k} 4v12`; } } return d; },
  complexity: ([a, t, b, e], r) => { let d = ''; const s = 34, nx = Math.ceil((b - a) / s) + 1, ny = Math.ceil((e - t) / 26) + 1, at = seq2(ny, j => seq2(nx, i => [a + (i + (j % 2) / 2) * s + (r() - 0.5) * 18, t + j * 26 + (r() - 0.5) * 14])); const link = (p, q) => { if (!q || r() < 0.34) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / l * 3.5, v = (q[1] - p[1]) / l * 3.5; d += `M${X(p[0] + u)} ${X(p[1] + v)}L${X(q[0] - u)} ${X(q[1] - v)}`; }; at.forEach((L, j) => L.forEach((p, i) => { d += `M${X(p[0] - 3)} ${X(p[1])}a3 3 0 1 0 6 0a3 3 0 1 0-6 0`; link(p, L[i + 1]); link(p, at[j + 1]?.[i]); link(p, at[j + 1]?.[i + (j % 2 ? 1 : -1)]); })); return d; },
};

const CSS = `
.campus{position:relative;width:100%;overflow:hidden;display:block;isolation:isolate;font:16px/1.25 Literata,Georgia,serif;contain:layout paint}
.campus svg{display:block;position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.campus .ck{stroke:var(--ci);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.campus .cm{all:unset;box-sizing:border-box;position:absolute;display:block;text-align:center;cursor:pointer;border-radius:8px;color:var(--ct);-webkit-tap-highlight-color:transparent}
.campus .cm:hover{background:none}
.campus .cm svg{position:relative;margin:auto}
.campus .cm .lift{transition:transform .28s cubic-bezier(.2,.8,.3,1.2)}
.campus .cm .shade{opacity:0;transition:opacity .28s}
.campus .cm:hover .lift,.campus .cm:focus-visible .lift{transform:translateY(-7px)}
.campus .cm:active .lift{transform:translateY(-2px)}
.campus .cm:hover .shade,.campus .cm:focus-visible .shade{opacity:.32}
.campus .cm{pointer-events:none}.campus .cm .lift,.campus .cm .lb{pointer-events:auto}.campus .cm .hit{pointer-events:all}
.campus .cm:focus-visible{outline:none}.campus .cm:focus-visible .lb{outline:3px solid var(--ct);outline-offset:4px;box-shadow:0 0 0 4px var(--ch);background:var(--ch);border-radius:3px}
.campus .cm b{display:block;font-weight:600;text-wrap:balance;text-decoration:underline transparent;text-decoration-thickness:2px;text-underline-offset:3px;transition:text-decoration-color .2s}
.campus .cm:hover b,.campus .cm:focus-visible b{text-decoration-color:currentColor}
.campus .cm .lb{display:block;width:fit-content;position:relative;margin-inline:auto}
.campus .cm i{display:block;font-style:normal;font-size:14px;line-height:1.3}
.campus .post{font-weight:600;font-size:14px;fill:var(--ci)}
.campus .cm .puff{pointer-events:none}
.campus .puff{fill:var(--cs);stroke:var(--ci);stroke-width:1.6;animation:cpPuff 6s linear infinite}
.campus .spin{animation:cpSpin 9s linear infinite}.campus .spin.long{animation-duration:22s}.campus .slow{animation:cpSpin 40s linear infinite}.campus .slow.back{animation-direction:reverse;animation-duration:30s}
.campus .roll{animation:cpRoll 14s ease-in-out infinite}
.campus .sw2{transform-origin:0 -64px;animation:cpTurn 9s ease-in-out infinite}
.campus .bob{animation:cpBob 5s ease-in-out infinite}
.campus .hook{animation:cpHook 7s ease-in-out infinite}
.campus .sway{transform-origin:0 -98px;animation:cpTip 8s ease-in-out infinite}
.campus .cloud,.campus .flock{animation:cpDrift linear infinite}
.campus .wing{animation:cpWing 1.1s ease-in-out infinite}
.campus .tw{animation:cpTw 5s ease-in-out infinite}
.campus .blink{animation:cpTw 3s steps(2,jump-none) infinite}
.campus .swell{animation:cpSwell 7s ease-in-out infinite}
.campus .rise{animation:cpRise 1.6s cubic-bezier(.3,.7,.3,1) .3s both}
.campus .wag{animation:cpWag 2.6s ease-in-out infinite}
.campus:not(.going) *{animation-play-state:paused!important}
@keyframes cpPuff{0%{transform:translate(0,2px) scale(.35);opacity:0}12%{opacity:1}70%{opacity:.9}100%{transform:translate(24px,-25px) scale(1.45);opacity:0}}
@keyframes cpSpin{to{transform:rotate(360deg)}}
@keyframes cpBob{0%,100%{transform:translateY(0) rotate(-.5deg)}50%{transform:translateY(2px) rotate(.6deg)}}
@keyframes cpHook{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}
@keyframes cpTip{0%,100%{transform:rotate(1.5deg)}50%{transform:rotate(-3.5deg)}}
@keyframes cpDrift{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}
@keyframes cpWing{0%,100%{transform:scaleY(1)}50%{transform:scaleY(-.4)}}
@keyframes cpTw{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes cpSwell{0%,100%{transform:translateX(0)}50%{transform:translateX(9px)}}
@keyframes cpRoll{0%,12%,100%{transform:translateX(-26px)}45%,65%{transform:translateX(30px)}}
@keyframes cpTurn{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}
@keyframes cpRise{from{transform:translateY(var(--d))}to{transform:none}}
@keyframes cpWag{0%,100%{transform:skewY(0)}50%{transform:skewY(7deg)}}
@media(prefers-reduced-motion:reduce){.campus .rise{animation:none}.campus .cm .lift,.campus .cm .shade,.campus .cm b{transition:none}}
`;

let live = null;
COURSE.campus = (host, opt) => {
  live?.stop(); if (!document.getElementById('campus-css')) { const s = document.createElement('style'); s.id = 'campus-css'; s.textContent = CSS; document.head.append(s); }
  const me = live = { stop() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect(); sys.removeEventListener('change', redo); calm.removeEventListener('change', redo); document.removeEventListener('visibilitychange', wake); if (live === me) live = null; } };
  let raf = 0, seen = false, last = 0, train = null, key = '';
  const dark = () => { const v = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g); return v && +v[0] < 100 && +v[1] < 110; };
  const box = document.createElement('div'); box.className = 'campus'; host.replaceChildren(box);
  const redo = () => { if (!box.isConnected) return me.stop(); const W = Math.round(box.clientWidth), n = dark(); if (!W || key === W + '|' + n) return; key = W + '|' + n; const f = box.contains(document.activeElement) && document.activeElement.dataset.t; train = draw(box, W, n, opt); if (f) box.querySelector(`[data-t="${f}"]`)?.focus({ preventScroll: true }); train(train.s); wake(); };
  const tick = now => { if (!box.isConnected) return me.stop(); raf = requestAnimationFrame(tick); const dt = last ? Math.min(now - last, 60) : 0; last = now; train(train.s += dt * 0.042); };
  function wake() { const go = seen && !document.hidden && !calm.matches && !!train; box.classList.toggle('going', go); cancelAnimationFrame(raf); last = 0; if (go) raf = requestAnimationFrame(tick); }
  const ro = new ResizeObserver(redo), io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; wake(); }), mo = new MutationObserver(redo);
  ro.observe(box); io.observe(box); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] }); sys.addEventListener('change', redo); calm.addEventListener('change', wake); document.addEventListener('visibilitychange', wake);
  redo(); document.fonts?.ready.then(() => { key = ''; redo(); });
};

/* how many stops each row gets: the front row stays full, and any gap is shared by the rows after it */
const shares = (n, per, R) => { const a = Array(R).fill(per); for (let gap = R * per - n, j = R - 1; gap > 0; gap--) { a[j]--; j = j > (R > 2 ? 1 : 0) ? j - 1 : R - 1; } return a; };

function draw(box, W, night, { tracks, go }) {
  const T = night ? NIGHT : DAY, n = tracks.length, wide = W >= 1100, mid = !wide && W >= 680, per = wide || (mid && n % 3 === 1) ? 4 : mid ? 3 : 2, tight = mid && per === 4, R = Math.ceil(n / per), sizes = shares(n, per, R), many = wide && R > 3, r = dice(41 + per), up = wide;
  box.style.setProperty('--ci', T.I); box.style.setProperty('--ct', T.text); box.style.setProperty('--ch', night ? '#0a1a36' : '#ffffff'); box.style.setProperty('--cs', night ? '#51658c' : '#ffffff');
  /* ---- where everything stands. Rows are counted from the far one; on wide screens the main line runs in front, on narrow ones it comes first */
  const big = W < 1280 ? W / 1280 : 1 + clamp(W / 1280 - 1, 0, 0.25) * 0.2, pitch = wide ? (many ? 164 : 168) + Math.max(0, big - 1) * 120 : tight ? 180 : mid ? 182 : W > 405 ? 204 : 199, first = wide ? (many ? 182 : 188) : mid ? 196 : 188, foot = wide ? 106 : tight ? 124 : mid ? 114 : 134, H = first + (R - 1) * pitch + foot;
  const reach = Math.min(W, 1760), off = (W - reach) / 2, S = [];
  for (let i = 0, g = 0, k = 0; i < n; i++, k++) {
    if (k === sizes[g]) { g++; k = 0; } const row = up ? R - 1 - g : g, count = sizes[g], right = g % 2 === 0, slot = right ? k : count - 1 - k, odd = g % 2;
    const [mA, mB] = wide ? (odd ? [0.158, 0.012] : [0.072, 0.148]) : mid ? (odd ? [0.085, 0.02] : [0.02, 0.085]) : (odd ? [0.115, 0.02] : [0.035, 0.1]), a = off + reach * mA, cell = reach * (1 - mA - mB) / count;
    const scale = (many ? { macro: 0.94, world: 0.93 }[tracks[i][0]] || 1 : tight && { world: 0.94, complexity: 0.9, design: 0.9 }[tracks[i][0]] || 1) * (wide ? (1.01 - (many ? 0.04 : 0.06) * (R - 1 - row)) * big * (many ? 0.97 : 1) : tight ? clamp(W / 1000, 0.76, 0.93) : mid ? clamp(W / 760, 0.88, 1) * 0.98 : clamp(W / 390, 0.92, 1.14) * 0.86);
    const dy = (wide ? (row % 2 ? [-6, 2, 0, 4] : row ? [5, 4, 8, -3] : many ? [3, -5, 3, -6] : [3, -5, -4, -8]) : tight ? [-6, 6, -2, 5] : mid ? [-6, 8, -4] : [-7, 9])[slot % per];
    S.push({ i, row, slot, right, x: a + cell * (slot + 0.5), y: first + row * pitch + dy, cell, s: scale, t: tracks[i], c: paletteOf(T, tracks[i][2]) });
  }
  /* ---- the landmarks themselves are buttons; their words are measured before the land is drawn */
  box.style.height = H + 'px'; box.replaceChildren(); const nav = document.createElement('div'); nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Courses'); box.append(nav);
  for (const p of S) {
    const [id, name, , total, k] = p.t, b = document.createElement('button'), aw = 190 * p.s, ah = 124 * p.s, lw = Math.min(p.cell - (tight ? 16 : mid ? 3 : 4), wide ? 250 : mid ? 224 : 168), w = Math.max(aw, lw); b.type = 'button'; b.className = 'cm'; b.dataset.t = id;
    const h = 78, hoist = k ? h * (1 - Math.min(1, k / total)) * 0.62 : 0, full = k >= total, flag = !k ? '' : P(`M-88 0V${-h - 12}`) + O(-88, -h - 14, 2.500, T.G) + `<g transform="translate(-88 ${X(-h + hoist)})"><g class="rise" style="--d:${X(h * 0.7 - hoist)}px"><g class="wag">${full ? P('M0-10H-25V9H0Z', T.G) + F('M-12.500-7.500l2.300 4.900 5.200.7-3.800 3.700.9 5.300-4.600-2.500-4.600 2.500.9-5.300-3.800-3.700 5.200-.7Z', T.R) : P('M0-10H-22L-16-1L-22 8H0Z', T.R)}</g></g></g>`;
    b.innerHTML = `<svg aria-hidden="true" width="${X(aw)}" height="${X(ah)}" viewBox="-95 -124 190 124"><rect class="hit" x="-84" y="-80" width="168" height="80" fill="none" pointer-events="all"/><ellipse class="shade" cx="0" cy="2" rx="80" ry="6" fill="${T.I}"/><g class="lift">${(MARKS[id] || MARKS.public)(p.c)}${flag}</g></svg><span class="lb" style="margin-top:${(id === 'world' ? 26 : 20) - (many ? 4 : 0)}px;max-width:${X(lw)}px"><b style="font-size:${W >= 1240 ? 17 : wide ? 15 : mid ? 16 : 15.5}px;line-height:1.2">${esc(name)}</b> <i>${k ? `${k} of ${total} finished` : `${total} ${total === 1 ? 'lesson' : 'lessons'}`}</i></span>`;
    b.style.cssText = `width:${X(w)}px;left:${X(clamp(p.x - w / 2, 0, W - w))}px;top:${X(p.y - ah)}px;z-index:${p.row + 1}`; b.onclick = () => go(id); nav.append(b);
    const shift = p.x - clamp(p.x - w / 2, 0, W - w) - w / 2; if (Math.abs(shift) > 0.5) b.style.paddingLeft = X(Math.max(0, shift * 2)) + 'px';
  }
  const o = box.getBoundingClientRect(); for (const p of S) { const b = nav.children[p.i], q = [...b.querySelectorAll('b,i')].flatMap(e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; }); p.lab = [Math.min(...q.map(v => v.left)) - o.left, Math.min(...q.map(v => v.top)) - o.top, Math.max(...q.map(v => v.right)) - o.left, Math.max(...q.map(v => v.bottom)) - o.top]; }

  /* ---- the line: one curve through every stop, looping back at the end of each row */
  const segs = [], rail = p => p.y + 8, cub = (a, b, c, d) => segs.push([a, b, c, d]);
  const goes = p => (p.right ? 1 : -1), half = p => 88 * p.s; const A = S[0], Z = S[n - 1];
  const enter = up ? [-60, rail(A) + 6] : [A.x - half(A) * 0.4, rail(A)]; if (up) cub(enter, [A.x * 0.4, rail(A) + 6], [A.x - 90, rail(A)], [A.x, rail(A)]); else cub([-60, rail(A) - 8], [-20, rail(A) - 8], [A.x - 60, rail(A)], [A.x, rail(A)]);
  let mainN = 0; for (let i = 0; i < n - 1; i++) { if (i === 3) mainN = segs.length; const p = S[i], q = S[i + 1], y1 = rail(p), y2 = rail(q);
    if (p.row === q.row) { const m = (p.x + q.x) / 2, bow = wide ? 7 : 4, ym = (y1 + y2) / 2 - bow, d = (m - p.x) * 0.5, tilt = (y2 - y1) * 0.22; cub([p.x, y1], [p.x + d, y1], [m - d, ym - tilt], [m, ym]); cub([m, ym], [m + d, ym + tilt], [q.x - d, y2], [q.x, y2]); }
    else { const g = goes(p), edge = g > 0 ? W - Math.max(off, 0) - (wide ? 34 : mid ? 18 : 10) : Math.max(off, 0) + (wide ? 34 : mid ? 18 : 10), ym = (y1 + y2) / 2, v = (ym - y1) * 0.62; cub([p.x, y1], [p.x + (edge - p.x) * 0.72, y1], [edge, ym - v], [edge, ym]); cub([edge, ym], [edge, ym + v], [q.x + (edge - q.x) * 0.72, y2], [q.x, y2]); } }
  const gz = goes(Z), endX = gz > 0 ? Math.min(W + 60, off + reach * (up ? 0.945 : 1.1)) : (up ? off + reach * 0.055 : -70); const tunnel = up && endX > 40 && endX < W - 30; cub([Z.x, rail(Z)], [Z.x + (endX - Z.x) * 0.4, rail(Z)], [endX - gz * 50, rail(Z) - 8], [endX, rail(Z) - 8]);
  const line = [], D = segs.map((s, i) => `${i ? '' : `M${s[0].map(X)}`}C${s.slice(1).map(v => v.map(X)).join(' ')}`).join(''), mainD = segs.slice(0, mainN || segs.length).map((s, i) => `${i ? '' : `M${s[0].map(X)}`}C${s.slice(1).map(v => v.map(X)).join(' ')}`).join('');
  let len = 0; for (const [a, b, c, d] of segs) for (let j = line.length ? 1 : 0; j <= 48; j++) { const t = j / 48, u = 1 - t, x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1], q = line[line.length - 1]; if (q) len += Math.hypot(x - q[0], y - q[1]); line.push([x, y, len]); }

  /* words keep clear of the line where it slopes past them */
  for (const p of S) { const q = line.filter(v => v[0] > p.lab[0] - 7 && v[0] < p.lab[2] + 7 && Math.abs(v[1] - rail(p)) < 34), push = clamp(Math.max(...q.map(v => v[1])) + (p.t[0] === 'world' ? 19 : 11) - p.lab[1], 0, 16); if (push > 0.5) { const e = nav.children[p.i].querySelector('.lb'); e.style.marginTop = X(parseFloat(e.style.marginTop) + push) + 'px'; p.lab[1] += push; p.lab[3] += push; } }

  /* and clear of the crane that stands in front of the harbour */
  { const p = S.find(q => q.t[0] === 'world'), q = S.find(v => v.t[0] === 'macro'); if (p && q && q.row === p.row + 1 && q.x < p.x) { const push = clamp(q.x + 94 * q.s + 8 - p.lab[0], 0, 48); if (push > 0.5 && p.lab[3] > q.y - 122 * q.s) { nav.children[p.i].querySelector('.lb').style.left = X(push) + 'px'; p.lab[0] += push; p.lab[2] += push; } } }

  /* ---- hills: every course has its own, and neighbours overlap like scenery on a stage */
  const rows = Array.from({ length: R }, (_, j) => S.filter(p => p.row === j).sort((a, b) => a.x - b.x));
  rows.forEach((L, j) => L.forEach((p, k) => {
    const l = L[k - 1], q = L[k + 1], lake = p.t[0] === 'world'; p.lake = lake; p.gl = l ? p.x - l.x : p.x + 260; p.gr = q ? q.x - p.x : W - p.x + 260; p.rise = lake ? 12 : (wide ? 50 : 46) * (0.8 + r() * 0.45); p.lean = (r() - 0.5) * 26; p.kl = l?.t[0] === 'world' ? 0.4 : 0.5; p.kr = q?.t[0] === 'world' ? 0.4 : 0.5; p.bot = (j < R - 1 ? first + (j + 1) * pitch : H) + 30; p.z = lake ? 0 : (k + j) % 2 ? 1 : 2;
    p.top = x => { if (lake) return p.y - p.rise; const v = x - p.x - p.lean, g = v < 0 ? p.gl : p.gr, u = Math.abs(v) / g, bump = Math.sin(x / 23 + p.i) * 0.9; const w = u * 0.5 / (v < 0 ? p.kl : p.kr); if (!(v < 0 ? l : q)) return p.y - p.rise + 42 * w * w / (w * w + 0.22) + bump; return p.y - p.rise + 30 * (w / 0.5) ** 2 + 420 * Math.max(0, w - 0.3) ** 2 + ((v < 0 ? l : q) ? 7000 * Math.max(0, w - 0.46) ** 2 : 0) + bump; };
  }));
  const crest = (j, x) => j >= R ? H - 34 : Math.min(...rows[j].map(p => Math.abs(x - p.x) < (x < p.x ? p.gl : p.gr) * 0.9 ? p.top(x) : 1e4));
  const defs = [], uid = 'cp' + (Math.random() * 1e6 | 0), taken = [], blocked = (x, y, w, h, pad = 3) => { const a = x - w / 2 - pad, b = x + w / 2 + pad, t = y - h - pad, e = y + pad; for (const q of taken) if (b > q[0] && a < q[2] && e > q[1] && t < q[3]) return true; for (let i = 0; i < line.length; i += 2) { const q = line[i]; if (q[0] > a - 4 && q[0] < b + 4 && q[1] > t - 2 && q[1] - 22 < e) return true; } return false; };
  for (const p of S) { taken.push([p.x - 88 * p.s, p.y - 124 * p.s, p.x + 88 * p.s, p.y + 6]); taken.push([p.lab[0] - 6, p.lab[1] - 2, p.lab[2] + 6, p.lab[3] + 4]); }
  if (tunnel) taken.push([endX - 90, rail(Z) - 60, endX + 90, rail(Z) + 8]);
  /* two signposts tell you where to begin and where the choice opens up */
  const signs = []; const post = (x, y, text, dir) => { const w = text.length * 7 + 22, h = 25; signs.push(`<g transform="translate(${X(x)} ${X(y)})">${P('M-2.500 0V-30H2.500V0Z', T.stone)}${P(dir > 0 ? `M${-w / 2} -46H${w / 2}l9 ${h / 2}l-9 ${h / 2}H${-w / 2}Z` : `M${w / 2} -46H${-w / 2}l-9 ${h / 2}l9 ${h / 2}H${w / 2}Z`, night ? '#f1dfae' : '#ffffff')}<text class="post" x="0" y="-28.500" text-anchor="middle">${text}</text></g>`); taken.push([x - w / 2 - 12, y - 50, x + w / 2 + 12, y + 4]); };

  let art = '';
  /* ---- sky */
  const hz = first - 40; art += Q(0, 0, W, H, T.sky[0]); { const wave = (y, a, f) => { let d = `M0 ${y}`; for (let x = 0; x <= W + 60; x += 60) d += `Q${x + 15} ${y - a} ${x + 30} ${y}T${x + 60} ${y}`; return F(d + `V${H}H0Z`, f); }; art += wave(hz * 0.36, 4, T.sky[1]) + wave(hz * 0.66, 3, T.sky[2]); }
  const sunX = wide ? off + reach * 0.86 : W * 0.8, sunY = wide ? 46 : 48;
  if (night) { let a = ''; const m = W * hz / 1500; for (let i = 0; i < m; i++) { const x = r() * W, y = r() * hz * 0.8, s = r(); if (Math.hypot(x - sunX, y - sunY) < 48) continue; a += s > 0.86 ? `<path class="tw" style="animation-delay:-${X(r() * 5)}s" d="M${X(x)} ${X(y - 5)}Q${X(x)} ${X(y)} ${X(x + 5)} ${X(y)}Q${X(x)} ${X(y)} ${X(x)} ${X(y + 5)}Q${X(x)} ${X(y)} ${X(x - 5)} ${X(y)}Q${X(x)} ${X(y)} ${X(x)} ${X(y - 5)}Z" fill="#fff6de"/>` : `<circle${s > 0.6 ? ` class="tw" style="animation-delay:-${X(r() * 5)}s"` : ''} cx="${X(x)}" cy="${X(y)}" r="${s > 0.4 ? 1.3 : 0.9}" fill="#fff6de" opacity="${s > 0.4 ? 0.95 : 0.6}"/>`; }
    art += a + `<circle cx="${X(sunX)}" cy="${sunY}" r="42" fill="#fff" opacity=".05"/><circle cx="${X(sunX)}" cy="${sunY}" r="32" fill="#fff" opacity=".06"/><circle cx="${X(sunX)}" cy="${sunY}" r="23" fill="#ffeec2"/><g fill="#ecd7a0"><circle cx="${X(sunX - 7)}" cy="${sunY - 6}" r="5"/><circle cx="${X(sunX + 8)}" cy="${sunY + 3}" r="3.600"/><circle cx="${X(sunX - 4)}" cy="${sunY + 10}" r="3"/></g>`; }
  else art += `<circle cx="${X(sunX)}" cy="${sunY}" r="42" fill="#fff" opacity=".25"/><circle cx="${X(sunX)}" cy="${sunY}" r="32" fill="#fff" opacity=".3"/><circle class="ck" cx="${X(sunX)}" cy="${sunY}" r="22" fill="#ffd35c"/>`;
  const cloud = (x, y, s, dur, op) => { const span = W + 320, u = (x + 160) / span; return `<g class="cloud" style="--a:-160px;--b:${W + 160}px;animation-duration:${dur}s;animation-delay:-${X(u * dur)}s"><g transform="translate(0 ${y}) scale(${s})">${night ? F('M-46 0a13 13 0 0 1 6-25a20 20 0 0 1 37-7a16 16 0 0 1 28 9a12 12 0 0 1 14 23Z', T.cloud) : P('M-46 0a13 13 0 0 1 6-25a20 20 0 0 1 37-7a16 16 0 0 1 28 9a12 12 0 0 1 14 23Z', T.cloud) + P('M-30-11q5-5 11-2M8-14q6-5 11 0')}</g></g>`; };
  art += (wide ? [[W * 0.1, 58, 0.9, 420], [W * 0.36, 40, 0.62, 520], [W * 0.62, 62, 0.8, 460], [W * 0.95, 78, 0.55, 560]] : mid ? [[W * 0.14, 60, 0.85, 380], [W * 0.52, 40, 0.6, 460], [W * 1.02, 82, 0.6, 420]] : [[W * 0.16, 52, 0.72, 300], [W * 0.56, 34, 0.5, 380]]).map(a => cloud(...a)).join('');
  /* a flock, or at night a pair of bats against the stars */
  { const m = night ? 0 : wide ? 6 : 4; let b = ''; for (let i = 0; i < m; i++) b += `<g transform="translate(${[0, -20, -18, -40, -37, -60][i]} ${[0, 9, -10, 17, -18, 24][i]})"><path class="wing" style="animation-delay:-${X(i * 0.23)}s" d="M-9-3Q-4-8 0-1Q4-8 9-3" fill="none" stroke="${T.I}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`; if (b) art += `<g class="flock" style="--a:-80px;--b:${W + 120}px;animation-duration:${X(W / 22)}s;animation-delay:-${X(W / 22 * 0.44)}s"><g transform="translate(0 ${wide ? 44 : 78})">${b}</g></g>`; }
  /* ---- mountains */
  const range = (base, tall, w0, f, snow, seed) => { const q = dice(seed); let s = ''; const peaks = []; for (let x = -w0 * 0.3; x < W + w0; x += w0 * (0.5 + q() * 0.4)) peaks.push([x, tall * (0.6 + q() * 0.55), w0 * (0.55 + q() * 0.3)]); const order = peaks.map((p, i) => [p, i]).sort((a, b) => a[1] % 2 - b[1] % 2);
    for (const [[x, h, w]] of order) { const y = base - h, a = `M${X(x - w)} ${base + 60}L${X(x - w * 0.45)} ${X(y + h * 0.5)}L${X(x - w * 0.36)} ${X(y + h * 0.42)}L${X(x)} ${X(y)}L${X(x + w * 0.3)} ${X(y + h * 0.36)}L${X(x + w * 0.42)} ${X(y + h * 0.42)}L${X(x + w)} ${base + 60}Z`; s += P(a, f); if (snow) s += P(`M${X(x)} ${X(y)}L${X(x - w * 0.2)} ${X(y + h * 0.235)}L${X(x - w * 0.1)} ${X(y + h * 0.2)}L${X(x - w * 0.02)} ${X(y + h * 0.33)}L${X(x + w * 0.08)} ${X(y + h * 0.2)}L${X(x + w * 0.2)} ${X(y + h * 0.25)}Z`, T.snow); s += P(`M${X(x + w * 0.1)} ${X(y + h * 0.4)}L${X(x + w * 0.2)} ${X(y + h * 0.58)}M${X(x + w * 0.02)} ${X(y + h * 0.5)}L${X(x + w * 0.06)} ${X(y + h * 0.6)}`); } return `<g class="mt">${s}</g>`; };
  art += range(hz + 26, wide ? 104 : 92, wide ? 190 : 150, T.far[0], 1, 12 + per) + range(hz + 34, wide ? 52 : 46, wide ? 150 : 120, T.far[1], 0, 5);
  /* ---- land, far to near */
  const TX = {}; const thing = (p, x, y, s, f) => at(x, y, X2(s), f(p.c)); const X2 = v => +v.toFixed(3);
  if (up) { post(Math.max(50, off + reach * 0.04), rail(S[0]) + (W < 1240 ? 60 : -14), 'Start here', 1); if (n > 4) { const q = S[4], p = S[3]; const x = Math.min(W - off - 128, (p.x + half(p) + 34 + W - off - 50) / 2); post(x, rail(p) - 24, 'Then choose a field', -1); } }
  for (let j = 0; j < R; j++) {
    let hills = j ? '' : F(`M0 ${first - 6}H${W}V${first + 90}H0Z`, mix(T.leaf2, T.far[1], 0.35)), stand = [];
    for (const p of [...rows[j]].sort((a, b) => a.z - b.z)) {
      const { c } = p, k = rows[j].indexOf(p), x0 = Math.max(-20, p.x - p.gl), x1 = Math.min(W + 20, p.x + p.gr), pts = []; for (let x = x0; x <= x1 + 7; x += 8) pts.push([x, Math.min(p.top(x), p.bot + 200)]);
      const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x)} ${X(y)}`).join(''), cl = `${uid}h${p.i}`, whole = `${d}V${p.bot}H${X(x0)}Z`; defs.push(`<clipPath id="${cl}"><path d="${whole}"/></clipPath>`);
      if (p.lake) { /* a far shore, then open water */ const sh = pts.map(([x], i) => `${i ? 'L' : 'M'}${X(x)} ${X(p.y - p.rise - 13 - 6 * Math.sin(x / 31) - 3 * Math.sin(x / 13))}`).join(''); hills += P(`${sh}V${p.bot}H${X(x0)}Z`, mix(c.leaf2, c.f, 0.25)); }
      hills += P(whole, c.f); let tex = (FIELD[p.t[0]] || FIELD.banks)([x0, p.y - p.rise, x1, p.bot], r), kind = ''; if (Array.isArray(tex)) [kind, tex] = tex;
      const lb = p.lab, blob = `<rect x="${X(lb[0] - 9)}" y="${X(lb[1] - 3)}" width="${X(lb[2] - lb[0] + 18)}" height="${X(lb[3] - lb[1] + 8)}" rx="14" fill="${c.f}"/>`;
      hills += `<g clip-path="url(#${cl})"><path d="${tex}" fill="none" stroke="${kind === 'wave' ? T.foam : c.line}" stroke-width="${kind === 'dots' ? 3.4 : kind === 'wave' ? 1.8 : 1.5}" stroke-linecap="round" stroke-linejoin="round"${kind === 'dash' ? ' stroke-dasharray="11 8"' : ''}${kind === 'wave' ? ' opacity=".75" class="swell"' : ''}/>${p.lake ? '' : `<path d="${d}" fill="none" stroke="${c.rim}" stroke-width="8"/>`}${p.lake ? '' : night ? `<ellipse cx="${X(p.x)}" cy="${X(p.y + 3)}" rx="${X(84 * p.s)}" ry="13" fill="${c.win}" opacity=".2"/>` : `<ellipse cx="${X(p.x)}" cy="${X(p.y + 1)}" rx="${X(86 * p.s)}" ry="8" fill="${c.I}" opacity=".13"/>`}${blob}</g>` + P(d);
    }
    art += hills;
    /* trees along the crest and in the dips; farms and sheep on the slopes */
    const sc = wide ? 0.72 + 0.14 * j / Math.max(1, R - 1) * 2 * 0.8 : 0.82, owner = x => rows[j].filter(p => !p.lake).reduce((a, p) => { const y = p.top(x), v = Math.abs(x - p.x) < (x < p.x ? p.gl : p.gr) ? y : 1e4; return v <= a[0] + 0.01 ? [v, p] : a; }, [1e4, null]);
    const onLake = (x, y) => rows[j].some(p => p.lake && Math.abs(x - p.x) < p.cell * 0.62 && owner(x)[0] > y - 6);
    const put = (kit, x, y, g) => { const [w, h, f] = kit, s = sc * g; if (x < 8 || x > W - 8 || blocked(x, y, w * s, h * s) || onLake(x, y)) return 0; const [t, p] = owner(x); if (!p || y < t + 1) return 0; stand.push([y, at(x, y, X2(s), f(p.c))]); taken.push([x - w * s * 0.42, y - h * s * 0.8, x + w * s * 0.42, y]); return 1; };
    const lo = x => Math.min(crest(j + 1, x) + 8, H - 40), area = W * pitch;
    for (let q = 0, got = 0; q < 260 && got < W / (wide ? 150 : 170); q++) { const x = r() * W, a = owner(x)[0] + 6, b = lo(x); if (b - a < 8) continue; const y = a + r() * (b - a); got += put(THINGS[(got + j * 3) % THINGS.length], x, y, 1); }
    for (let q = 0; q < 34; q++) { const x = r() * W, a = owner(x)[0] + 4, b = lo(x), y = q % 2 ? a + r() * 7 : a + r() * (b - a); for (let m = 0, w = 1 + (r() * 4 | 0), kit = TREES[r() * TREES.length | 0]; m < w; m++) put(r() < 0.7 ? kit : TREES[r() * TREES.length | 0], x + m * 15 * sc * (r() < 0.5 ? 1 : 1.2), clamp(y + (r() - 0.5) * 9, a, Math.max(a, b)), 0.85 + r() * 0.35); }
    if (night) for (let q = 0; q < 8; q++) { const x = r() * W; put([10, 30, lampp], x, owner(x)[0] + 8 + r() * 60, 1); }
    art += stand.sort((a, b) => a[0] - b[0]).map(a => a[1]).join('');
  }
  /* ---- the coast in front: sand, shallows, open sea */
  { const y0 = H - (wide ? 26 : 34), edge = (y, a, k) => { let d = ''; for (let x = -10; x <= W + 12; x += 12) d += `${d ? 'L' : 'M'}${x} ${X(y + Math.sin(x / 83 + k) * a + Math.sin(x / 29 + k * 2) * a * 0.35)}`; return d; }, fill = `V${H + 5}H-10Z`;
    art += P(edge(y0 - 7, 4, 1) + fill, T.sand) + F(edge(y0, 4, 1) + fill, T.foam) + F(edge(y0 + 3, 4, 1) + fill, T.sea[0]) + F(edge(y0 + 13, 3, 1.6) + fill, T.sea[1]); let d = ''; for (let x = 20; x < W; x += 74) d += `M${x + (x * 7 % 31)} ${H - 7 - (x % 3) * 2}q4-4 8 0t8 0`; art += `<path class="swell" d="${d}" fill="none" stroke="${T.foam}" stroke-width="1.800" stroke-linecap="round" opacity=".7"/>`; if (night) art += seq(4, i => Q(X(sunX - 15 + i * 3 + (i % 2 ? 7 : -3)), H - 19 + i * 5, 30 - i * 6, 2.4, '#ffeec2'));
    const c = paletteOf(T, '#ffffff'), sail = f => '<g class="bob">' + P('M0-6V-34') + P('M3-32C15-26 19-16 18-9H3Z', T.W) + P('M-3-28L-14-9H-3Z', f) + P('M-20-6H22L15 3H-13Z', T.R) + '</g>'; for (const [u, s, f] of wide ? [[0.34, 0.7, T.W], [0.8, 0.8, T.B]] : [[0.3, 0.75, T.W]]) art += at(W * u, H - 7, s, sail(f)); }
  /* ---- the line itself, drawn as maps draw a railway: ink with white dashes; over water it stands on arches */
  let way = ''; for (const p of S) if (p.lake) { const pts = line.filter(q => Math.abs(q[1] - rail(p)) < 11 && Math.abs(q[0] - p.x) < p.cell * 0.56 && owner2(p, q[0]) > q[1] - 4); if (pts.length > 2 && Math.max(...pts.map(q => q[0])) - Math.min(...pts.map(q => q[0])) > 50) { const a = Math.min(...pts.map(q => q[0])), b = Math.max(...pts.map(q => q[0])), yAt = x => pts.reduce((m, q) => Math.abs(q[0] - x) < Math.abs(m[0] - x) ? q : m)[1], m = Math.max(3, Math.round((b - a) / 20)), w = (b - a) / m; let d = ''; for (let i = 0; i <= m; i++) d += `${i ? 'L' : 'M'}${X(a + i * w)} ${X(yAt(a + i * w))}`; for (let i = m; i >= 0; i--) { const x = a + i * w, y = yAt(x) + 14; d += `L${X(x + (i < m ? 2.5 : 0))} ${X(y)}`; if (i) d += `L${X(x - 2.5)} ${X(y)}V${X(y - 4)}a${X(w / 2 - 2.5)} 6 0 0 0-${X(w - 5)} 0`; } way += P(d + 'Z', T.W); } }
  function owner2(p, x) { return Math.min(...rows[p.row].filter(q => !q.lake).map(q => Math.abs(x - q.x) < (x < q.x ? q.gl : q.gr) ? q.top(x) : 1e4)); }
  way += `<path class="line" d="${D}" fill="none" stroke="${T.I}" stroke-width="7" stroke-linecap="round"/><path d="${mainD}" fill="none" stroke="${T.I}" stroke-width="9" stroke-linecap="round"/><path d="${D}" fill="none" stroke="${night ? '#b9c6df' : '#fff'}" stroke-width="3" stroke-dasharray="9 9"/><path d="${mainD}" fill="none" stroke="${T.R}" stroke-width="5"/><path d="${mainD}" fill="none" stroke="${night ? '#dfe6f4' : '#fff'}" stroke-width="5" stroke-dasharray="9 9"/>`;
  art += way + signs.join('');
  const svg = (inner, z) => { const h = document.createElement('div'); h.innerHTML = `<svg aria-hidden="true" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="z-index:${z}">${inner}</svg>`; return h.firstChild; };
  box.prepend(svg(`<defs>${defs.join('')}</defs>` + art, 0));
  /* ---- the train, on top so that it passes in front of the landmarks */
  const car = f => P('M-11-4V-13H11V-4Z', f) + Q(-7.5, -11, 5, 4, T.win) + Q(2.5, -11, 5, 4, T.win) + `<g fill="${T.I}"><circle cx="-6.500" cy="-2.500" r="2.800"/><circle cx="6.500" cy="-2.500" r="2.800"/></g>`;
  const loco = (night ? `<path d="M13-9L78-20V4Z" fill="${T.win}" opacity=".3"/>` : '') + P('M-12-4V-19H-3V-12H9Q13-11 13-4Z', T.R) + P('M-14-19H-1') + P('M4-12V-18M2-18.500H7') + Q(-9.500, -16, 4.500, 5, T.win) + `<g fill="${T.I}"><circle cx="-7" cy="-2.500" r="3.200"/><circle cx="2" cy="-2.500" r="2.600"/><circle cx="8.500" cy="-2.500" r="2.600"/></g>` + `<g transform="translate(4 -21) scale(-.5 .5)">${seq(3, i => `<circle class="puff" r="6" style="animation-delay:-${i * 2}s"/>`)}</g>`;
  const top = svg((tunnel ? '' : '') + `<g class="tr">${[car(T.W), car(T.G), car(T.B), car(T.W), loco].map(q => `<g>${q}</g>`).join('')}</g>` + (tunnel ? `<g transform="translate(${X(endX)} ${X(rail(Z) - 8)})">${P(`M-4 6V-24Q${gz * 10}-52 ${gz * 34}-46Q${gz * 66}-44 ${gz * 84} 6Z`, Z.c.deep)}${P('M-17 6V-14a17 17 0 0 1 34 0V6H10V-13a10 10 0 0 0-20 0V6Z', T.stone)}<path d="M-10 6V-13a10 10 0 0 1 20 0V6Z" fill="${T.I}"/></g>` : ''), 40); box.append(top);
  const cars = [...top.querySelectorAll('.tr>g')].reverse(), scaleAt = y => wide ? (0.82 + 0.3 * clamp((y - first) / Math.max(1, (R - 1) * pitch), 0, 1)) * big : 0.92;
  const spot = v => { let a = 0, b = line.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (line[m][2] <= v) a = m; else b = m; } const p = line[a], q = line[b], t = clamp((v - p[2]) / (q[2] - p[2] || 1), 0, 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  /* the carriages are seen from the side; on a bend they turn away and look shorter */
  const run = s => { const total = len + 260, at0 = ((s % total) + total) % total; let back = 0; cars.forEach((g, i) => { const v = at0 - back, on = v > 1 && v < len - (tunnel ? 6 : 1); if (!on) { g.setAttribute('visibility', 'hidden'); back += 25; return; } const [x, y] = spot(v), k = scaleAt(y), [xa, ya] = spot(Math.max(0, v - 7)), [xb, yb] = spot(Math.min(len, v + 7)), an = Math.atan2(yb - ya, xb - xa), co = Math.cos(an), dir = co < 0 ? -1 : 1, wide_ = Math.max(0.42, Math.abs(co)), tilt = Math.atan2(Math.sin(an), Math.abs(co)) * 180 / Math.PI * (Math.abs(co) > 0.75 ? 1 : 0.75 * Math.abs(co) ** 0.7); g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${X(x)} ${(y - 2.5).toFixed(2)}) rotate(${X(tilt)}) scale(${(dir * k * wide_).toFixed(3)} ${k.toFixed(3)})`); back += 25 * k * Math.max(0.5, Math.abs(co)); }); };
  run.s = (S[1] ? line.find(q => S[0].row === S[1].row && q[0] > (S[0].x + S[1].x) / 2 + 50)?.[2] : 0) || 300; return run;
}
}
