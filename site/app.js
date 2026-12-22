/* Economy machine: drawing and controls. The maths lives in engine.js. */
{
const START = { seed: 7, bank: 1, fire: 0.1 }; // a failure worth watching: 14 more banks fall, one at a time
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = (v, d = 1) => v.toFixed(d).replace('-', '−'), pct = (v, d = 1) => fmt(v * 100, d) + '%', signed = (v, d = 1) => (v > 0 ? '+' : '') + pct(v, d);
const redraws = []; // everything that must repaint when the size or theme changes
const visible = new Map();
const seen = new IntersectionObserver(es => es.forEach(e => visible.set(e.target.id, e.isIntersecting)), { rootMargin: '80px' });
document.querySelectorAll('section').forEach(s => seen.observe(s));
const on = id => visible.get(id) && !document.hidden && !$(id).hidden;
const fail = m => { $('err').hidden = false; $('err').textContent = m; };

/* Resolve a CSS colour variable to [r,g,b] in the scope of an element. */
const rgb = (name, el = document.body) => { const s = document.createElement('span'); s.style.color = `var(${name})`; el.append(s); const c = getComputedStyle(s).color.match(/[\d.]+/g).slice(0, 3).map(Number); s.remove(); return c; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const source = fetch('engine.js').then(q => { if (!q.ok) throw Error(q.status); return q.text(); }).then(t => URL.createObjectURL(new Blob([t], { type: 'text/javascript' }))).catch(() => 'engine.js');
const work = handlers => {
  let w = null; const wait = [];
  source.then(url => {
    w = new Worker(url); w.onmessage = e => handlers[e.data.type]?.(e.data);
    w.onerror = e => fail('A solver stopped: ' + (e.message || 'the background worker could not start') + '. Reload the page to try again.');
    wait.splice(0).forEach(m => w.postMessage(m));
  }).catch(() => fail('This browser blocked the background solvers, so the simulations cannot run.'));
  return { postMessage: m => w ? w.postMessage(m) : wait.push(m) };
};
/* Heavy work starts when its lesson comes near the screen, not all at once on load. */
const near = (id, fn) => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: '600px' }); o.observe($(id)); };
window.EMAPI = {};


function sliders(host, defs, change) {
  $(host).innerHTML = defs.map(d => `<label class="s"><span>${d.name}</span><output id="${d.id}O"></output>${d.h ? `<small>${d.h}</small>` : ''}<input type="range" id="${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.v}"></label>`).join('');
  const get = () => Object.fromEntries(defs.map(d => [d.key, +$(d.id).value]));
  const show = () => defs.forEach(d => { $(d.id + 'O').textContent = d.f(+$(d.id).value); });
  defs.forEach(d => $(d.id).addEventListener('input', () => { show(); change(get(), d.key); }));
  show(); get.show = show; return get;
}

/* ---------------------------------------------------------------- Charts */
const nice = (lo, hi, n) => { const s0 = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(s0)), s = [1, 2, 2.5, 5, 10].map(m => m * p).find(v => v >= s0); const o = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6; v += s) o.push(Math.abs(v) < s * 1e-6 ? 0 : v); return o; };
/* One plot: optional image under it, lines, marks, crosshair and tooltip. get() returns the current options, or null. */
function plot(id, get) {
  const box = $(id); box.innerHTML = '<div class="key"></div><svg></svg><div class="tip"></div>';
  const [key, svg, tip] = box.children; let S;
  const draw = () => {
    const o = get(); if (!o) return;
    const W = box.clientWidth; if (!W) return; const H = o.h || 200, l = o.left ?? 46, r = 10, t = 8, b = 38, { x: [x0, x1], y: [y0, y1] } = o;
    const X = v => l + (v - x0) / (x1 - x0) * (W - l - r), Y = v => t + (y1 - v) / (y1 - y0) * (H - t - b), fx = o.fx || (v => fmt(v, 0)), fy = o.fy || (v => fmt(v, 0));
    S = { o, X, Y, W, H, l, r, t, b, x0, x1, y0, y1, fx, fy };
    svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    key.style.display = o.lines?.length > 1 || o.key ? '' : 'none';
    key.innerHTML = o.key || (o.lines || []).map(s => `<span><i style="background:var(${s.c})"></i>${s.name}</span>`).join('');
    let g = ''; const clip = id + 'c';
    g += `<clipPath id="${clip}"><rect x="${l}" y="${t}" width="${W - l - r}" height="${H - t - b}"/></clipPath>`;
    if (o.img) g += `<image href="${o.img}" x="${l}" y="${t}" width="${W - l - r}" height="${H - t - b}" preserveAspectRatio="none" style="image-rendering:${o.smooth ? 'auto' : 'pixelated'}"/>`;
    for (const v of nice(y0, y1, H < 150 ? 2 : 4)) g += (o.img ? '' : `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>`) + `<text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${fy(v)}</text>`;
    for (const v of nice(x0, x1, W < 420 ? 4 : 7)) g += `<text x="${X(v)}" y="${H - b + 18}" text-anchor="middle">${fx(v)}</text>`;
    if (y0 < 0 && y1 > 0 && !o.img) g += `<line x1="${l}" x2="${W - r}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--soft)"/>`;
    if (o.now) g += `<line class="now" y1="${t}" y2="${H - b}" stroke="var(--ink)" stroke-width="1.5" visibility="hidden"/>`;
    g += `<g clip-path="url(#${clip})">`;
    for (const s of o.lines || []) g += `<path fill="none" stroke="var(${s.c})" stroke-width="${s.w || 2}" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 5"' : ''} d="M${s.p.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}"/>`;
    if (o.vline != null) g += `<line x1="${X(o.vline)}" x2="${X(o.vline)}" y1="${t}" y2="${H - b}" stroke="var(${o.vc || '--ink'})" stroke-width="1.5"/>`;
    if (o.dot) g += `<circle cx="${X(o.dot[0])}" cy="${Y(o.dot[1])}" r="7" fill="var(--ink)" stroke="var(--bg)" stroke-width="2.5"/>`;
    g += `</g><text x="${W - r}" y="${H - 3}" text-anchor="end">${o.xl}</text><line class="hx" y1="${t}" y2="${H - b}" stroke="var(--soft)" visibility="hidden"/>`;
    svg.innerHTML = g; svg.style.cursor = o.pick ? 'crosshair' : '';
  };
  const at = e => { const q = svg.getBoundingClientRect(), px = e.clientX - q.left, py = e.clientY - q.top; const c = v => Math.max(0, Math.min(1, v)); return [S.x0 + c((px - S.l) / (S.W - S.l - S.r)) * (S.x1 - S.x0), S.y1 - c((py - S.t) / (S.H - S.t - S.b)) * (S.y1 - S.y0), px, py]; };
  const move = e => {
    if (!S) return; const [x, y, px, py] = at(e), o = S.o; let h = '', gx = x;
    if (o.tip) h = o.tip(x, y);
    else if (o.lines?.length) {
      const P = o.lines[0].p; let k = 0; P.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(P[k][0] - x)) k = i; }); gx = P[k][0];
      h = (o.tx || (v => S.fx(v)))(gx) + o.lines.map(s => { let j = 0; s.p.forEach((p, i) => { if (Math.abs(p[0] - gx) < Math.abs(s.p[j][0] - gx)) j = i; }); return `<br>${o.lines.length > 1 ? s.name + ' ' : ''}${(o.ft || S.fy)(s.p[j][1])}`; }).join('');
    }
    if (!h) return; tip.innerHTML = h; tip.style.display = 'block';
    tip.style.left = Math.max(0, Math.min(S.W - tip.offsetWidth, px > S.W / 2 ? px - tip.offsetWidth - 14 : px + 14)) + 'px'; tip.style.top = key.offsetHeight + Math.max(0, py - 50) + 'px';
    const hx = svg.querySelector('.hx'); hx.setAttribute('visibility', o.img ? 'hidden' : 'visible'); hx.setAttribute('x1', S.X(gx)); hx.setAttribute('x2', S.X(gx));
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerleave', () => { tip.style.display = 'none'; svg.querySelector('.hx')?.setAttribute('visibility', 'hidden'); });
  svg.addEventListener('click', e => { if (S?.o.pick) { const [x, y] = at(e); S.o.pick(x, y); } });
  draw.now = v => { const n = svg.querySelector('.now'); if (!n || !S) return; n.setAttribute('visibility', 'visible'); n.setAttribute('x1', S.X(v)); n.setAttribute('x2', S.X(v)); };
  redraws.push(draw); return draw;
}
/* Paint a grid of values into an image; row 0 is the bottom. */
const paint = (nx, ny, color) => {
  const c = document.createElement('canvas'); c.width = nx; c.height = ny; const g = c.getContext('2d'), I = g.createImageData(nx, ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const q = color(x, y), i = ((ny - 1 - y) * nx + x) * 4; I.data[i] = q[0]; I.data[i + 1] = q[1]; I.data[i + 2] = q[2]; I.data[i + 3] = 255; }
  g.putImageData(I, 0, 0); return c.toDataURL();
};
const canvas2d = c => { const d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (c.width !== W * d | 0 || c.height !== H * d | 0) { c.width = W * d | 0; c.height = H * d | 0; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); return [g, W, H]; };
const drag = (c, view, click) => {
  let p = null, moved = 0;
  c.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; moved = 0; });
  addEventListener('pointermove', e => { if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); view.yaw += dx * 0.006; view.held = true; if (e.pointerType === 'mouse') view.pitch = Math.max(0.15, Math.min(1.45, view.pitch + dy * 0.005)); p = [e.clientX, e.clientY]; view.dirty = true; });
  addEventListener('pointerup', e => { if (p && moved < 6 && e.target === c && click) { const r = c.getBoundingClientRect(); click(e.clientX - r.left, e.clientY - r.top); } p = null; });
  addEventListener('pointercancel', () => { p = null; });
};

/* 3D relief: a height field in WebGL2 with contour lines, orthographic view */
class Relief {
  constructor(c, nx, nz, { sx = 1, sz = 1, up = 0.3, zoom = 1, yaw = 0.6, pitch = 0.75, lift = 0, every = 0.1, flat = 1 }) {
    this.flat = flat;
    Object.assign(this, { c, nx, nz, sx, sz, up, zoom, yaw, pitch, lift, every, dirty: true });
    this.h = new Float32Array(nx * nz); this.to = new Float32Array(nx * nz);
    const gl = this.gl = c.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const P = this.P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec2 p; layout(location=1) in vec3 q; uniform vec4 v; uniform vec4 s; out float h; out vec3 n;
      void main(){ h=q.x; n=normalize(vec3(-q.y*v.x+q.z*v.y,1.,-q.y*v.y-q.z*v.x)); float a=p.x*v.x-p.y*v.y, d=p.x*v.y+p.y*v.x, y=q.x*s.z;
      gl_Position=vec4(a*s.x,(y*v.w-d*v.z)*s.y+s.w,-(d*v.w+y*v.z)*.4,1.); }`));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; in float h; in vec3 n; uniform vec3 A,B,C; uniform float e; out vec4 o;
      void main(){ vec3 c=h<.5?mix(A,B,smoothstep(0.02,.5,h)):mix(B,C,smoothstep(.5,.85,h));
      float l=dot(normalize(n),normalize(vec3(-.6,.6,.5))); c*=.6+.52*max(l,0.);
      float k=h/e, w=fwidth(k); float r=1.-smoothstep(0.,1.2,abs(fract(k-.5)-.5)/max(w,1e-4)); c=mix(c,A*.55,r*.35*step(w,.5)); o=vec4(c,1.); }`));
    gl.linkProgram(P); gl.useProgram(P); this.u = Object.fromEntries(['v', 's', 'A', 'B', 'C', 'e'].map(k => [k, gl.getUniformLocation(P, k)]));
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); this.flat ??= 1; this.fresh = true;
    const p = new Float32Array(nx * nz * 2), ix = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0;
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { p[(z * nx + x) * 2] = (x / (nx - 1) - 0.5) * sx; p[(z * nx + x) * 2 + 1] = (z / (nz - 1) - 0.5) * sz; }
    for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx - 1; x++) { const a = z * nx + x; ix.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], k); k += 6; }
    const buf = (t, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
    buf(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.q = new Float32Array(nx * nz * 3); this.qb = buf(gl.ARRAY_BUFFER, this.q, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    buf(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.count = ix.length; gl.enable(gl.DEPTH_TEST);
  }
  tint(a, b, c) { this.cols = [a, b, c]; this.dirty = true; }
  scale() { const W = this.c.clientWidth, H = this.c.clientHeight, S = Math.min(W / 1.42, H / 1.0) * this.zoom; return [W, H, S]; }
  project(x, y, z) { const [W, H, S] = this.scale(), c = Math.cos(this.yaw), s = Math.sin(this.yaw), d = x * s + z * c; return [W / 2 + (x * c - z * s) * S, H / 2 - ((y * this.up * Math.cos(this.pitch) - d * Math.sin(this.pitch)) * S + this.lift * H / 2)]; }
  ground(px, py) { const [W, H, S] = this.scale(), a = (px - W / 2) / S, d = ((py - H / 2) + this.lift * H / 2) / S / Math.sin(this.pitch), c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [(a * c + d * s) / this.sx + 0.5, (d * c - a * s) / this.sz + 0.5]; }
  /* First point of the surface under the cursor: slide down the view ray until it goes underground. */
  pick(px, py) {
    const [, , S] = this.scale(); let hit = null;
    for (let y = 1.05; y >= 0 && !hit; y -= 0.01) { const [u, v] = this.ground(px, py + y * this.up * Math.cos(this.pitch) * S); if (u < 0 || v < 0 || u > 1 || v > 1) continue; if (this.h[Math.round(v * (this.nz - 1)) * this.nx + Math.round(u * (this.nx - 1))] >= y) hit = [u, v]; }
    return hit;
  }
  frame(ease = 0.2) {
    const { gl, nx, nz, h, to, q } = this; if (!gl) return; let m = 0;
    for (let i = 0; i < h.length; i++) { const d = to[i] - h[i]; m = Math.max(m, Math.abs(d)); h[i] += d * ease; }
    if (!this.c.clientWidth || (m < 5e-4 && !this.dirty && !this.live)) return; this.dirty = false;
    if (m >= 5e-4 || this.fresh) { this.fresh = false; this.upload(); }
    this.draw();
  }
  upload() {
    const { gl, nx, nz, h, q } = this;
    const kx = this.up * this.flat * (nx - 1) / this.sx / 2, kz = this.up * this.flat * (nz - 1) / this.sz / 2;
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const i = z * nx + x; q[i * 3] = h[i]; q[i * 3 + 1] = (h[z * nx + Math.min(nx - 1, x + 1)] - h[z * nx + Math.max(0, x - 1)]) * kx; q[i * 3 + 2] = (h[Math.min(nz - 1, z + 1) * nx + x] - h[Math.max(0, z - 1) * nx + x]) * kz; }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q); this.onUpload?.();
  }
  draw() {
    const { gl } = this, d = Math.min(2, devicePixelRatio || 1), [W, H, S] = this.scale(); if (this.c.width !== (W * d | 0) || this.c.height !== (H * d | 0)) { this.c.width = W * d | 0; this.c.height = H * d | 0; }
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.P); gl.bindVertexArray(this.vao);
    gl.uniform4f(this.u.v, Math.cos(this.yaw), Math.sin(this.yaw), Math.sin(this.pitch), Math.cos(this.pitch)); gl.uniform4f(this.u.s, 2 * S / W, 2 * S / H, this.up * this.flat, this.lift);
    ['A', 'B', 'C'].forEach((k, i) => gl.uniform3fv(this.u[k], this.cols[i].map(v => v / 255))); gl.uniform1f(this.u.e, this.every);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0); this.after?.(gl, W, H, S);
  }
}

/* ---------------------------------------------------------------- Cities */
const city = new Relief($('cityGL'), 128, 128, { up: 0.2, zoom: 1.2, yaw: 0.5, pitch: 0.62, lift: -0.06, every: 9, flat: 0.12 });
let cMode = 'build', playing = true, disp = null, seed = 4, waiting = false, towns = [], lorries = [], wantZoom = 1.2, wantPitch = null, night = 0, wantNight = 0, skyAt = 0;
/* Skyline: every crowded cell gets a tower, drawn as instanced boxes with windows. Lorries use the same boxes. */
if (city.gl) {
  const gl = city.gl, rnd = EM.rng(11), hash = Float32Array.from({ length: 128 * 128 * 4 }, rnd), MAX = 9000, box = new Float32Array(MAX * 6), cars = new Float32Array(260 * 6); let count = 0;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in vec2 b;
    uniform vec4 v,s; out vec3 N; out vec2 t; out float k,H,Y;
    void main(){ vec3 q=vec3(a.x+p.x*a.z,p.y*a.w+.004,a.y+p.z*b.y); t=vec2((abs(n.x)>.5?p.z:p.x)+.5,p.y*a.w); k=b.x; H=a.w; Y=p.y;
    N=vec3(n.x*v.x-n.z*v.y,n.y,n.x*v.y+n.z*v.x); float x=q.x*v.x-q.z*v.y,d=q.x*v.y+q.z*v.x;
    gl_Position=vec4(x*s.x,(q.y*v.w-d*v.z)*s.y+s.w,-(d*v.w+q.y*v.z)*.4,1.); }`));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec3 N; in vec2 t; in float k,H,Y; uniform float night; out vec4 o;
    float h(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233))+k*91.7)*43758.5453); }
    void main(){ float l=max(dot(normalize(N),normalize(vec3(-.6,.65,.5))),0.);
    if(k<0.){ o=vec4((k<-1.5?vec3(1.,.36,.34):vec3(1.))*(.7+.4*l),1.); return; }
    vec3 wall=mix(vec3(.8,.88,.95),vec3(1.),k); wall=mix(wall,vec3(.9,.2,.22),step(.93,k)*.9); wall*=mix(.62+.5*l,.2+.2*l,night);
    if(abs(N.y)<.5){ vec2 g=vec2(t.x*4.,t.y*230.),f=fract(g),w=fwidth(g); float m=step(.22,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8), fade=1.-smoothstep(.35,.9,max(w.x,w.y)); m=mix(mix(.3,.6,night),m,fade);
      float lit=mix(.5,step(.42,h(floor(g))),fade); wall=mix(wall,mix(wall*vec3(.45,.6,.78),mix(vec3(.16,.22,.32),vec3(1.,.96,.84),lit),night),m*mix(.75,1.,night)); wall+=night*(1.-fade)*vec3(.5,.36,.12)*(.35+.65*smoothstep(0.,.5,k))*(1.-step(.93,k)*.6); }
    o=vec4(wall,1.); }`));
  gl.linkProgram(P); const u = Object.fromEntries(['v', 's', 'night'].map(k => [k, gl.getUniformLocation(P, k)]));
  const V = []; const face = (n, a, b, c, d) => [a, b, c, a, c, d].forEach(p => V.push(...p, ...n)), m = -0.5, M = 0.5;
  face([0, 1, 0], [m, 1, m], [M, 1, m], [M, 1, M], [m, 1, M]); face([1, 0, 0], [M, 0, m], [M, 0, M], [M, 1, M], [M, 1, m]); face([-1, 0, 0], [m, 0, m], [m, 0, M], [m, 1, M], [m, 1, m]); face([0, 0, 1], [m, 0, M], [M, 0, M], [M, 1, M], [m, 1, M]); face([0, 0, -1], [m, 0, m], [M, 0, m], [M, 1, m], [m, 1, m]);
  const cube = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cube); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  const layer = data => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, cube); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); for (const [i, n, o] of [[2, 4, 0], [3, 2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1); } return { vao, b }; };
  const A = layer(box), B = layer(cars);
  city.onUpload = () => { // turn population into towers
    count = 0; const h = city.h, g = 1 / 127;
    for (let i = 0; i < h.length && count < MAX; i++) {
      const d = h[i]; if (d < 0.185) continue; const x = i % 128, z = i / 128 | 0, r = hash[i * 4], q = hash[i * 4 + 1]; if (r < 0.1) continue; // a gap for a square or a street
      const tall = Math.pow(Math.max(0, d - 0.15), 1.35) * (0.4 + 0.75 * q) * 0.95, w = g * (0.62 + 0.3 * hash[i * 4 + 2]);
      box.set([x * g - 0.5 + (hash[i * 4 + 3] - 0.5) * g * 0.2, z * g - 0.5, w, Math.max(0.006, tall * city.up), (r - 0.1) / 0.9, g * (0.62 + 0.3 * q)], count++ * 6);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, A.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, box, 0, count * 6);
  };
  const route = c => { // big and nearby towns trade most
    if (towns.length < 5) return false; let s = 0; const pick = f => { let t = 0; const w = towns.map(f); w.forEach(v => { t += v; }); let y = rnd() * t; for (let i = 0; i < w.length; i++) if ((y -= w[i]) <= 0) return towns[i]; return towns[0]; };
    c.a = pick(t => t[2]); c.b = pick(t => t === c.a ? 0 : t[2] * Math.exp(-0.09 * Math.hypot(t[0] - c.a[0], t[1] - c.a[1]))); c.len = Math.hypot(c.a[0] - c.b[0], c.a[1] - c.b[1]); c.p = 0; return c.len > 1;
  };
  for (let i = 0; i < 260; i++) lorries.push({ p: 2, a: null, red: rnd() < 0.4 });
  city.drive = dt => { for (const c of lorries) { if (!c.a || c.p >= 1) { if (!route(c)) { c.a = null; continue; } if (!c.on) { c.p = rnd(); c.on = 1; } } c.p += dt * 7 / c.len; } };
  city.after = (gl, W, H, S) => {
    let n = 0; const g = 1 / 127;
    for (const c of lorries) if (c.a) { const dx = c.b[0] - c.a[0], dz = c.b[1] - c.a[1], q = Math.min(1, c.p), x = c.a[0] + dx * q - dz / c.len * 0.35, z = c.a[1] + dz * q + dx / c.len * 0.35, al = Math.abs(dx) > Math.abs(dz); cars.set([x * g - 0.5, z * g - 0.5, al ? 0.0062 : 0.0034, 0.0045, c.red ? -2 : -1, al ? 0.0034 : 0.0062], n++ * 6); }
    gl.useProgram(P); gl.uniform4f(u.v, Math.cos(city.yaw), Math.sin(city.yaw), Math.sin(city.pitch), Math.cos(city.pitch)); gl.uniform4f(u.s, 2 * S / W, 2 * S / H, 1, city.lift); gl.uniform1f(u.night, night);
    gl.bindVertexArray(A.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, count);
    if (n) { gl.bindVertexArray(B.vao); gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cars, 0, n * 6); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, n); }
  };
}
const cityW = work({
  city(d) {
    waiting = false; for (let i = 0; i < d.L.length; i++) city.to[i] = Math.min(1, Math.log1p(d.L[i]) / Math.log(90));
    $('cN').textContent = d.cities; $('cU').textContent = pct(d.urban, 0); towns = d.list;
    for (const c of lorries) if (c.a && !(towns.some(t => t[0] === c.a[0] && t[1] === c.a[1]) && towns.some(t => t[0] === c.b[0] && t[1] === c.b[1]))) c.a = null; // no driving to towns that are gone
  },
  disp(d) { disp = d.g; const m = Math.max(...disp), k = disp.indexOf(m) + 1; $('cP').textContent = m > 0 ? 'about ' + Math.round(0.866 * k * k) : 'no'; drawDisp(); },
});
const drawDisp = plot('cDisp', () => disp && ({ h: 190, x: [1, 24], y: [-Math.max(0.03, 1.5 * Math.max(...disp)), Math.max(0.01, ...disp.slice(0, 24)) * 1.25], xl: 'ripples across the map', fy: v => pct(v, Math.abs(v) < 0.02 && v ? 1 : 0), ft: v => 'grows ' + pct(v, 2), tx: v => v + ' ripples', left: 52, lines: [{ name: 'Growth rate', c: '--red', p: disp.slice(0, 24).map((g, i) => [i + 1, g]) }] }));
const cGet = sliders('cCtl', [
  { id: 'cTau', key: 'tau', name: 'Cost of moving goods', h: 'Fuel, roads, shipping', min: 6, max: 24, step: 0.5, v: 14, f: v => v < 10 ? 'cheap' : v < 17 ? 'medium' : 'expensive' },
  { id: 'cMu', key: 'mu', name: 'Spending on factory goods', h: 'The rest goes on food from the countryside', min: 0.25, max: 0.6, step: 0.01, v: 0.45, f: v => pct(v, 0) },
  { id: 'cPsi', key: 'psi', name: 'Cost of living in a crowd', h: 'Rent rises as a city fills up', min: 0.02, max: 0.1, step: 0.005, v: 0.03, f: v => v < 0.04 ? 'low' : v < 0.07 ? 'medium' : 'high' },
  { id: 'cSig', key: 'sigma', name: 'How alike products are', h: 'If they are all the same, being near matters less', min: 4, max: 8, step: 0.1, v: 5, f: v => fmt(v) },
], p => cityW.postMessage({ type: 'citySet', p }));
let firstCity = true; // the first city is already grown, so there is something to change; 'Start again' begins from an empty plain
const cityNew = () => { waiting = true; towns = []; lorries.forEach(c => { c.a = null; c.on = 0; }); cityW.postMessage({ type: 'cityNew', p: cGet(), seed: seed++, warm: still || firstCity ? 120 : 0, dt: 6 }); firstCity = false; };
drag($('cityGL'), city, (x, y) => { const q = city.pick(x, y); if (!q) return; const [u, v] = q; cityW.postMessage({ type: 'cityBrush', x: Math.round(u * 127), y: Math.round(v * 127), mode: cMode }); if (!playing) cityW.postMessage({ type: 'cityStep', steps: 0, dt: 6 }); });
const press = (on, off) => { $(on).setAttribute('aria-pressed', 'true'); $(off).setAttribute('aria-pressed', 'false'); };
$('cBuild').onclick = () => { cMode = 'build'; press('cBuild', 'cRaze'); };
$('cRaze').onclick = () => { cMode = 'raze'; press('cRaze', 'cBuild'); };
$('cPlay').onclick = () => { playing = !playing; $('cPlay').textContent = playing ? 'Pause' : 'Play'; };
$('cNear').onclick = () => { const close = wantZoom < 2; wantZoom = close ? 3.6 : 1.2; wantPitch = close ? 0.4 : 0.62; $('cNear').textContent = close ? 'Fly back out' : 'Fly closer'; };
const seaTint = () => city.tint(mix([10, 66, 116], [10, 41, 71], night).map((v, i) => v * 1.12 + [4, 8, 12][i]), mix([120, 164, 204], [70, 92, 120], night), [214, 229, 242]);
const sky = n => { night = n; const c = mix([10, 66, 116], [10, 41, 71], n).map(Math.round); $('cities').style.setProperty('--sea', `rgb(${c})`); $('cities').style.setProperty('--bg', `rgb(${c})`); seaTint(); $('cNight').textContent = wantNight ? 'Make it day' : 'Make it night'; };
$('cNight').onclick = () => { wantNight = wantNight ? 0 : 1; };
$('cReset').onclick = () => { cityNew(); if (!playing) $('cPlay').click(); };
cityNew();

/* ---------------------------------------------------------------- Market */
let market = new EM.Market({ cap: 99 }), today = null, prices = [], dayAt = 0, mAge = 0, mBefore = null;
const CAP = 10, mGet = sliders('mCtl', [
  { id: 'mCap', key: 'cap', name: 'Highest legal price', min: 2, max: CAP, step: 0.25, v: CAP, f: v => v >= CAP ? 'no limit' : '$' + fmt(v, 2) },
  { id: 'mTax', key: 'tax', name: 'Tax on each cup', min: 0, max: 4, step: 0.25, v: 0, f: v => '$' + fmt(v, 2) },
  { id: 'mWant', key: 'want', name: 'How much people crave coffee', min: -2, max: 2, step: 0.25, v: 0, f: v => v ? (v > 0 ? '+$' : '−$') + fmt(Math.abs(v), 2) + ' a cup' : 'normal' },
  { id: 'mCost', key: 'cost', name: 'Bad harvest: beans cost more', min: 0, max: 4, step: 0.25, v: 0, f: v => v ? '+$' + fmt(v, 2) + ' a cup' : 'normal' },
], p => { market.set({ ...p, cap: p.cap >= CAP ? 99 : p.cap }); sayMarket(); drawMP(); });
const usd = v => '$' + v.toFixed(2);
function sayMarket() {
  const t = market.theory(), p = mGet(), el = $('mSay');
  el.textContent = p.cap < t.free && p.cap < CAP ? `The price can’t rise past ${usd(p.cap)}, so ${t.short} people who would pay that go home with nothing. Without the limit it would settle near ${usd(t.free)}.`
    : p.tax ? `Buyers pay about ${usd(t.price)} and shops keep ${usd(t.price - p.tax)}. The tax is split between them, whoever hands it over.`
    : p.cost ? 'Costly beans push some shops out. The higher price tells everyone else to go easy on coffee, with no announcement needed.'
    : p.want ? (p.want > 0 ? 'More craving, higher price. That tempts costlier shops to open, so more cups get made.' : 'Fewer fans, lower price. The costliest shops stop selling.')
    : `Shops keep guessing, and prices settle near ${usd(t.price)}, where buyers and sellers match up.`;
}
const drawMP = plot('mPath', () => prices.length > 1 && ({ h: 190, now: 0, x: [Math.max(0, market.days - 120), Math.max(120, market.days)], y: [0, 10], left: 40, fy: v => '$' + v, ft: usd, tx: v => 'Day ' + v, xl: 'days', lines: [{ name: 'Average price paid', c: '--red', p: prices }, { name: 'Where supply meets demand', c: '--soft', dash: 1, p: prices.map(p => [p[0], p[2]]) }] }));
function marketDay() {
  today = market.day(); mAge = 0; const t = market.theory(); if (today.trades.length) prices.push([market.days, today.price, t.free]); if (prices.length > 121) prices.shift(); drawMP();
  $('mFig').innerHTML = [['Price today', today.trades.length ? usd(today.price) : 'none'], ['Cups sold', today.q], ['Would pay, got none', today.short], ['Value created', '$' + today.worth.toFixed(0)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
const person = (g, x, y, h, fill) => { // feet at x,y
  const r = h * 0.17; g.beginPath(); g.arc(x, y - h + r, r, 0, 7); g.moveTo(x - h * 0.17, y); g.lineTo(x - h * 0.17, y - h * 0.44); g.quadraticCurveTo(x - h * 0.17, y - h * 0.62, x, y - h * 0.62); g.quadraticCurveTo(x + h * 0.17, y - h * 0.62, x + h * 0.17, y - h * 0.44); g.lineTo(x + h * 0.17, y); g.closePath(); fill ? g.fill() : g.stroke();
};
function drawMarket() {
  if (!today) return; const [g, W, H] = canvas2d($('market')), blue = rgb('--blue'), red = rgb('--red'), ink = rgb('--ink'), soft = rgb('--soft'), css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
  const l = 38, n = market.n, X = i => l + 10 + (i + 0.5) / n * (W - l - 16), Y = v => H - 14 - Math.max(0, Math.min(11.5, v)) / 11.5 * (H - 40), ph = Math.max(13, Math.min(26, (W - l) / n * 1.55)), { cap, tax } = market.p;
  g.font = '13px Literata,Georgia,serif'; g.fillStyle = css(soft); g.textAlign = 'right'; g.lineWidth = 1;
  for (let v = 0; v <= 10; v += 2) { g.fillText('$' + v, l - 6, Y(v) + 4); g.strokeStyle = css(soft, 0.18); g.beginPath(); g.moveTo(l, Y(v)); g.lineTo(W, Y(v)); g.stroke(); }
  const f = still ? 1 : Math.min(1, mAge / 0.35); // deals fly from buyer to shop
  for (const [i, j] of today.trades) { const a = X(i), b = Y(market.v[i]) - ph / 2, c = X(j), d = Y(market.c[j] + tax) - ph / 2; g.strokeStyle = css(ink, 0.16); g.lineWidth = 1; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); if (f < 1) { g.fillStyle = css(ink, 0.8); g.beginPath(); g.arc(a + (c - a) * f, b + (d - b) * f, 2.6, 0, 7); g.fill(); } }
  for (let i = 0; i < n; i++) {
    g.lineWidth = 1.3; g.fillStyle = css(blue); g.strokeStyle = css(blue, 0.75); person(g, X(i), Y(market.v[i]), ph, today.got[i] >= 0);
    const y = Y(market.c[i] + tax), s = ph * 0.62; g.fillStyle = css(red); g.strokeStyle = css(red, 0.75); g.beginPath(); g.moveTo(X(i) - s / 2, y); g.lineTo(X(i) - s / 2, y - s * 0.6); g.lineTo(X(i), y - s * 1.15); g.lineTo(X(i) + s / 2, y - s * 0.6); g.lineTo(X(i) + s / 2, y); g.closePath(); today.sold[i] >= 0 ? g.fill() : g.stroke();
  }
  const line = (v, t, c, dash, up) => { g.strokeStyle = css(c); g.lineWidth = 2.5; g.setLineDash(dash); g.beginPath(); g.moveTo(l, Y(v)); g.lineTo(W, Y(v)); g.stroke(); g.setLineDash([]); g.font = '600 15px Literata,Georgia,serif'; g.textAlign = 'left'; const w = g.measureText(t).width; g.fillStyle = css(rgb('--bg'), 0.88); g.fillRect(l + 4, Y(v) + (up ? -25 : 5), w + 8, 20); g.fillStyle = css(c); g.fillText(t, l + 8, Y(v) + (up ? -10 : 20)); };
  if (cap <= CAP) line(cap, 'legal limit ' + usd(cap), red, [7, 5], true);
  if (today.trades.length) line(today.price, 'price today ' + usd(today.price), ink, [], cap > CAP);
}
for (let i = 0; i < 6; i++) marketDay(); sayMarket();

/* ------------------------------------------------------------ Households */
const NA = 82, NZ = 33, house = new Relief($('houseGL'), NA, NZ, { sx: 1.1, sz: 0.62, up: 0.5, zoom: 1.14, yaw: -0.5, pitch: 0.55, lift: -0.2, every: 0.1 });
drag($('houseGL'), house);
let H = null, path = null, guess = null, hBusy = false, hNext = null, hTop = 0.02, shockId = 0;
/* Parade: one person per 2% of households, as tall as their wealth (after Jan Pen, 1971). */
const line = { h: new Float32Array(50), to: new Float32Array(50), hover: -1 };
const each = (lor, K) => { const at = q => { let i = 1; while (i < lor.length - 1 && lor[i][0] < q) i++; const [a, b] = lor[i - 1], [c, d] = lor[i]; return b + (d - b) * Math.min(1, (q - a) / (c - a || 1)); }; return Array.from({ length: 50 }, (_, i) => Math.max(0, (at((i + 1) / 50) - at(i / 50)) * 50 * K)); };
const march = (lor, K) => line.to.set(each(lor, K / H.base.K));
let spots = [];
const giant = (g, x, y, h, room) => { // head, body, arms and legs, never wider than the space in line
  const w = Math.min(room, h * 0.42), r = Math.min(w * 0.36, h * 0.12), top = y - h, sh = top + r * 2.25, hip = y - (h - r * 2) * 0.46; g.beginPath(); g.arc(x, top + r, r, 0, 7); g.fill();
  g.beginPath(); g.roundRect(x - w / 2, sh, w, Math.max(1, hip - sh), w * 0.28); g.fill(); const leg = w * 0.34; g.fillRect(x - w * 0.4, hip - w * 0.3, leg, y - hip + w * 0.3); g.fillRect(x + w * 0.4 - leg, hip - w * 0.3, leg, y - hip + w * 0.3);
};
function drawParade() {
  if ($('parade').clientWidth < 60) return; // not laid out yet
  const [g, W, Hh] = canvas2d($('parade')), css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, blue = rgb('--blue'), red = rgb('--red'), soft = rgb('--soft'), ink = rgb('--ink'), bg = rgb('--bg');
  for (let i = 0; i < 50; i++) line.h[i] += (line.to[i] - line.h[i]) * (still ? 1 : 0.14);
  const U = (Hh - 40) / 6, wide = i => 0.55 + line.h[i] * 0.42; let tot = 0; for (let i = 0; i < 50; i++) tot += wide(i); const k = (W - 16) / tot; let x = 8; spots = [];
  for (let i = 0; i < 50; i++) { const w = wide(i) * k; spots.push([x + w / 2, w]); x += w; }
  const F = Hh - 24; g.strokeStyle = css(soft, 0.5); g.beginPath(); g.moveTo(0, F + 1); g.lineTo(W, F + 1); g.stroke();
  for (let i = 0; i < 50; i++) { g.fillStyle = css(mix(i > 44 ? red : blue, bg, i === line.hover ? 0.4 : 0)); giant(g, spots[i][0], F, Math.max(3, line.h[i] * U), spots[i][1] * 0.86); }
  g.strokeStyle = css(ink, 0.7); g.setLineDash([5, 5]); g.beginPath(); g.moveTo(0, F - U); g.lineTo(W, F - U); g.stroke(); g.setLineDash([]);
  g.font = '14px Literata,Georgia,serif'; g.fillStyle = css(soft); g.textAlign = 'left'; g.fillText('average wealth', 8, F - U - 8); g.fillText('poorest', 8, Hh - 5); g.textAlign = 'right'; g.fillText('richest 10% in red', W - 8, Hh - 5);
}
$('parade').onpointermove = e => { const q = $('parade').getBoundingClientRect(), x = e.clientX - q.left; let b = 0; spots.forEach((s, i) => { if (Math.abs(s[0] - x) < Math.abs(spots[b][0] - x)) b = i; }); line.hover = b; const t = $('pTip'), v = line.to[b]; t.innerHTML = `Person ${b + 1} of 50<br>${v < 0.01 ? 'has almost nothing saved' : 'owns ' + fmt(v, v < 1 ? 2 : 1) + '× the average'}`; t.style.display = 'block'; t.style.left = Math.max(0, Math.min(q.width - t.offsetWidth, x - t.offsetWidth / 2)) + 'px'; };
$('parade').onpointerleave = () => { line.hover = -1; $('pTip').style.display = 'none'; };
const view = map => { press(map ? 'vMap' : 'vPar', map ? 'vPar' : 'vMap'); $('parBox').hidden = map; $('mapBox').hidden = !map; house.dirty = true; $('vNote').textContent = map ? 'Every household, placed by wealth and earnings. Height is how many there are, square-root scaled. The red wall on the left is people with no savings. Drag to turn.' : 'Each person stands for 2% of households. Average height is average wealth before any taxes. Point at someone to see what they own.'; };
$('vPar').onclick = () => view(false); $('vMap').onclick = () => view(true); view(false);
const surface = m => { for (let z = 0; z < NZ; z++) { const f = z / (NZ - 1) * 8, j = Math.min(7, f | 0), t = f - j; for (let i = 0; i < NA; i++) house.to[(NZ - 1 - z) * NA + i] = Math.min(1.15, Math.sqrt((m[i * 9 + j] * (1 - t) + m[i * 9 + j + 1] * t) / hTop) * 0.95); } };
const houseW = work({
  house(d) {
    H = d; hTop = Math.max(...d.base.m) * 1.0; surface(d.now.m); march(d.now.lorenz, d.now.K); const n = d.now, b = d.base, same = Math.abs(n.K - b.K) < 1e-6;
    const row = (t, v, was) => `<div><dt>${t}</dt><dd>${v}<small>${same ? '&nbsp;' : was}</small></dd></div>`, w = v => 'was ' + v;
    $('hFig').innerHTML = row('Wealth gap (Gini)', fmt(n.gini, 2), w(fmt(b.gini, 2))) + row('Spending gap (Gini)', fmt(n.spend, 2), w(fmt(b.spend, 2))) + row('Richest 10% own', pct(n.top10, 0), w(pct(b.top10, 0))) + row('No savings at all', pct(n.broke), w(pct(b.broke))) + row('Output', same ? '100%' : pct(n.Y / b.Y, 1), 'of what it was') + row('Interest rate', pct(n.r), w(pct(b.r)));
    $('hMs').textContent = same ? 'No taxes yet. Try the first slider.' : `Everyone gets a payment worth ${pct(n.T / n.Y, 0)} of output per person. In the long run the average person is as well off as if their spending ${d.cev < 0 ? 'fell' : 'rose'} ${pct(Math.abs(d.cev))}. Solved in ${Math.round(d.ms)} ms.`;
    drawLor(); hBusy = false; if (hNext) { const q = hNext; hNext = null; ask(q); }
  },
  iter(d) { if (d.id !== shockId) return; guess = d; path = null; $('hSay').textContent = `Working it out. Guess ${d.it}: people’s plans and prices disagree by ${pct(d.err, 3)}.`; drawPath(); },
  path(d) {
    if (d.id !== shockId) return; // the sliders moved while this was solving
    guess = null; path = d; const s = H.now, b = H.base, pre = d.kind === 'policy' ? b : s; d.ref = { K: pre.K, Y: pre.Y, C: pre.Y - 0.06 * pre.K };
    const at = y => d.t.findIndex(t => t >= y), g0 = d.gini[0], low = Math.min(...d.C.map(c => c / d.ref.C - 1));
    $('hSay').textContent = {
      policy: Math.abs(s.K - b.K) < 1e-6 ? 'There are no taxes to vote on yet. Move one of the first two sliders, then try again.' : `${pct(d.win, 0)} would vote ${d.win > 0.5 ? 'yes, so it passes' : 'for it, so it fails'}. Each person compares the rest of their life with and without the taxes, including the years of change. On average it is ${d.cev < 0 ? 'a loss' : 'a gain'} worth ${pct(Math.abs(d.cev))} of lifetime spending.`,
      slump: `Work produces 10% less, but spending falls only ${pct(-low)} at worst. People dip into savings to soften the blow. That is what savings are for.`,
      war: `With so much destroyed, what’s left is precious: interest jumps from ${pct(s.r)} to ${pct(d.r[0])}, so saving pays. After 20 years, ${pct((d.K[at(20)] - d.K[0]) / (s.K - d.K[0]), 0)} of the loss has been rebuilt.`,
      level: `Everything above the top-10% line is shared out. The wealth gap drops from ${fmt(s.gini, 2)} to ${fmt(g0, 2)} overnight, but after 50 years it is back to ${fmt(d.gini[at(50)], 2)}. A one-off fix fades, because luck never stops.`,
    }[d.kind]; lock(false); $('hYr').value = 0; showYear(0); if (!still) $($('mapBox').hidden ? 'parBox' : 'mapBox').scrollIntoView({ block: 'nearest' }); replay = still ? -1 : 0; repAt = performance.now() + 900; drawPath();
  },
});
let replay = -1, repAt = 0;
const lock = b => document.querySelectorAll('#hShock button').forEach(x => { x.disabled = b; });
const ask = q => { if (hBusy) { hNext = q; return; } hBusy = true; houseW.postMessage(q); };
const hGet = sliders('hCtl', [
  { id: 'hTax', key: 'tax', name: 'Tax on earnings', h: 'Shared out equally to everyone', min: 0, max: 0.5, step: 0.01, v: 0, f: v => pct(v, 0) },
  { id: 'hW', key: 'wtax', name: 'Yearly tax on wealth', h: 'Also shared out equally', min: 0, max: 0.05, step: 0.0025, v: 0, f: v => pct(v, 2) },
  { id: 'hRisk', key: 'risk', name: 'How much luck matters', h: 'The spread between a good year and a bad one', min: 0.2, max: 0.9, step: 0.05, v: 0.6, f: v => fmt(v, 2) },
  { id: 'hGam', key: 'gamma', name: 'How cautious people are', h: 'Cautious people save more', min: 1.5, max: 5, step: 0.25, v: 2, f: v => fmt(v, 2) },
], p => { path = guess = null; replay = -1; shockId++; lock(false); $('hYr').value = 0; $('hYrO').textContent = 'year 0'; ask({ type: 'house', p }); $('hSay').textContent = 'Pick one and watch how people react over the next hundred years.'; drawPath(); });
const showYear = i => { if (!path) return; surface(path.M[i]); march(path.lor[i], path.K[i]); $('hYrO').textContent = 'year ' + Math.round(path.t[i]); };
$('hYr').oninput = () => { replay = -1; showYear(+$('hYr').value); drawPath(); };
$('hShock').onclick = e => { const k = e.target.dataset.k; if (!k) return; lock(true); replay = -1; shockId++; $('hSay').textContent = 'Working out 220 years of everyone’s plans…'; houseW.postMessage({ type: 'shock', id: shockId, p: hGet(), kind: k }); };
const drawPath = plot('hPath', () => {
  $('hPathBox').hidden = !guess && !path;
  if (guess) { const k = guess.K.map((v, i) => [guess.t[i], v / H.now.K - 1]).filter(p => p[0] <= 100); return span({ lines: [{ name: 'Best guess so far', c: '--blue', p: k }] }); }
  if (!path?.ref) return;
  const s = k => path[k].map((v, i) => [path.t[i], v / path.ref[k] - 1]).filter(p => p[0] <= 100);
  return span({ vline: path.t[+$('hYr').value], lines: [{ name: 'Total wealth', c: '--blue', p: s('K') }, { name: 'Spending', c: '--red', p: s('C') }, { name: 'Output', c: '--soft', p: s('Y') }] });
});
const span = o => { const v = o.lines.flatMap(l => l.p.map(p => p[1])), lo = Math.min(-0.02, ...v), hi = Math.max(0.02, ...v), d = (hi - lo) * 0.08; return { h: 260, x: [0, 100], y: [lo - d, hi + d], xl: 'years after the shock', fy: v => pct(v, 0), ft: v => signed(v), tx: v => 'Year ' + Math.round(v), ...o }; };
const drawLor = plot('hLor', () => H && ({ h: 230, x: [0, 1], y: [0, 1], fx: v => pct(v, 0), fy: v => pct(v, 0), xl: 'poorest to richest households', tx: v => 'Poorest ' + pct(v, 0), ft: v => 'own ' + pct(v), lines: [{ name: 'This economy', c: '--red', p: H.now.lorenz }, { name: 'No taxes', c: '--blue', dash: 1, p: H.base.lorenz }, { name: 'Perfectly equal', c: '--line', p: [[0, 0], [1, 1]] }] }));
near('households', () => { ask({ type: 'house', p: hGet() }); $('hSay').textContent = 'Pick one and watch how people react over the next hundred years.'; });
const houseTags = () => {
  if (!H || $('mapBox').hidden) return; const put = (id, t, x, y, z) => { const p = house.project(x, y, z), W = $('houseGL').clientWidth, e = $(id); e.textContent = t; const w = e.offsetWidth / 2; e.style.left = Math.max(w, Math.min(W - w, p[0])) + 'px'; e.style.top = p[1] + 'px'; };
  const ax = yrs => (Math.pow(yrs * H.now.Y / 160, 1 / 2.6) * 99 / (NA - 1) - 0.5) * 1.1, f = Math.cos(house.yaw) > 0 ? 1 : -1;
  put('hA', 'no wealth', -0.55, 0, 0.37 * f); put('hB', '5 years’ income', ax(5), 0, 0.37 * f); put('hC', '25 years’', ax(25), 0, 0.37 * f); put('hD', f > 0 ? 'high earners at the back' : 'low earners at the back', 0.5, 0, -0.37 * f);
};

/* ------------------------------------------------------------- Contagion */
let phaseT, net, pos, dead = new Set(), res = null, saved = -1, round = -1, bSeed = START.seed, phase = null, lastTick = 0;
const bGet = sliders('bCtl', [
  { id: 'bZ', key: 'z', name: 'Loans per bank', h: 'How many others each bank lends to', min: 0.5, max: 12, step: 0.25, v: 4, f: v => fmt(v, 2) },
  { id: 'bC', key: 'cap', name: 'Safety cushion', h: 'A bank’s own money, as a share of what it holds', min: 0.005, max: 0.08, step: 0.0025, v: 0.04, f: v => pct(v, 2) },
  { id: 'bF', key: 'fire', name: 'Panic selling', h: 'How far prices fall when failed banks sell up', min: 0, max: 0.6, step: 0.02, v: START.fire, f: v => fmt(v, 2) },
], (p, k) => { build(k === 'z'); if (dead.size) hit([...dead][0], true); if (k === 'fire') { clearTimeout(phaseT); phaseT = setTimeout(askPhase, 250); } drawPhase(); });
function build(layout) {
  const { z, cap } = bGet(); net = EM.network(60, z, cap, bSeed); saved = -1; res = null; round = -1; if (!layout && pos) return;
  const r = EM.rng(bSeed + 9), P = Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 60); return [q * Math.cos(a), q * Math.sin(a) + r() * 0.01]; });
  const E = net.lend.flatMap((l, i) => l.map(([j]) => [i, j]));
  for (let it = 0; it < 220; it++) { // springs along loans, repulsion everywhere
    const F = P.map(p => [-p[0] * 0.25, -p[1] * 0.25]);
    for (let i = 0; i < 60; i++) for (let j = 0; j < i; j++) { const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], q = dx * dx + dy * dy + 0.002, f = 0.012 * Math.sqrt(net.size[i] * net.size[j]) / q; F[i][0] += dx * f; F[i][1] += dy * f; F[j][0] -= dx * f; F[j][1] -= dy * f; }
    for (const [i, j] of E) { const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], f = 0.35 / Math.max(3, z); F[i][0] += dx * f; F[i][1] += dy * f; F[j][0] -= dx * f; F[j][1] -= dy * f; }
    const s = 0.12 * (1 - it / 260); P.forEach((p, i) => { p[0] += Math.max(-0.1, Math.min(0.1, F[i][0] * s)); p[1] += Math.max(-0.1, Math.min(0.1, F[i][1] * s)); });
  }
  const m = [0, 1].map(k => { const v = P.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; }); pos = P.map(p => p.map((v, k) => (v - m[k][0]) / (m[k][1] - m[k][0])));
}
const xy = (i, W, Hh) => [34 + pos[i][0] * (W - 68), 34 + pos[i][1] * (Hh - 68)], rad = i => 4.5 * Math.sqrt(net.size[i]) + 2;
function hit(i, fast) { dead = new Set([i]); saved = -1; res = EM.clear(net, dead, bGet().fire); round = fast || still ? res.rounds.length - 1 : 0; lastTick = performance.now(); say(); bankDirty = true; }
let bankDirty = true;
function say() {
  if (!res) { $('bSay').textContent = 'Every bank is standing. Click one to fail it.'; $('bRescue').disabled = true; return; }
  const n = res.rounds.slice(0, round + 1).reduce((s, r) => s + r.fresh.length, 0), end = round >= res.rounds.length - 1; $('bRescue').disabled = !end || res.count < 2;
  const f = [...dead][0] + 1; if (saved >= 0) return;
  $('bSay').textContent = end ? (res.count === 1 ? `Bank ${f} fails and nobody follows. The cushions hold.` : `Bank ${f} takes ${res.count - 1} ${res.count === 2 ? 'other' : 'others'} down with it, in ${res.rounds.length - 1} ${res.rounds.length === 2 ? 'wave' : 'waves'}. ${res.count > 40 ? 'The whole system is gone.' : 'Now try saving just one of them.'}`) : round ? `Wave ${round}: ${n} banks down. Their lenders are next to feel it.` : `Bank ${f} fails. Everyone it owes money to takes a loss.`;
}
function drawBank() {
  const [g, W, Hh] = canvas2d($('bank')), blue = rgb('--blue'), red = rgb('--red'), ink = rgb('--ink'), bg = rgb('--bg'), css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`, down = i => res && res.when[i] >= 0 && res.rounds.findIndex(r => r.fresh.includes(i)) <= round;
  for (const pass of [0, 1]) net.lend.forEach((l, i) => l.forEach(([j, v]) => { const bad = down(j); if (!!bad !== !!pass) return; const [a, b] = xy(i, W, Hh), [c, d] = xy(j, W, Hh); g.strokeStyle = bad ? css(red, 0.5) : css(ink, 0.13); g.lineWidth = bad ? 1 + v * 9 : 1; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + (d - b) * 0.12, (b + d) / 2 - (c - a) * 0.12, c, d); g.stroke(); }));
  const live = res && saved < 0 && round >= 0 ? (performance.now() - lastTick) / 520 : 2; // losses travelling to the lenders
  if (live < 1 && !still) { const f = res.rounds[round]?.fresh || []; g.fillStyle = css(red); net.lend.forEach((l, i) => l.forEach(([j]) => { if (!f.includes(j)) return; const [a, b] = xy(j, W, Hh), [c, d] = xy(i, W, Hh), mx = (a + c) / 2 + (d - b) * -0.12, my = (b + d) / 2 + (c - a) * 0.12, t = live, x = (1 - t) ** 2 * a + 2 * t * (1 - t) * mx + t * t * c, y = (1 - t) ** 2 * b + 2 * t * (1 - t) * my + t * t * d; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); })); bankDirty = true; }
  for (let i = 0; i < 60; i++) { const [x, y] = xy(i, W, Hh); g.beginPath(); g.arc(x, y, rad(i), 0, 7); g.fillStyle = css(down(i) ? red : blue); g.fill(); g.lineWidth = 2; g.strokeStyle = css(bg); g.stroke(); if (dead.has(i) || i === saved) { g.beginPath(); g.arc(x, y, rad(i) + 4, 0, 7); g.strokeStyle = css(ink); g.lineWidth = 2.5; g.stroke(); } }
}
const nearest = e => { const r = $('bank').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, d = 24; for (let i = 0; i < 60; i++) { const [a, c] = xy(i, r.width, r.height), q = Math.hypot(a - x, c - y) - rad(i); if (q < d) { d = q; b = i; } } return [b, x, y, r.width]; };
$('bank').onclick = e => { const [i] = nearest(e); if (i >= 0) hit(i); };
$('bank').onpointermove = e => { const [i, x, y, W] = nearest(e), t = $('bTip'); if (i < 0) { t.style.display = 'none'; return; } t.innerHTML = `Bank ${i + 1}<br>lends to ${net.lend[i].length}, borrows from ${net.lend.filter(l => l.some(q => q[0] === i)).length}<br>cushion ${pct(net.eq[i] / (net.eq[i] + net.dep[i] + net.owe[i]))} of assets`; t.style.display = 'block'; t.style.left = (x > W / 2 ? x - t.offsetWidth - 16 : x + 16) + 'px'; t.style.top = Math.max(0, y - 70) + 'px'; };
$('bank').onpointerleave = () => { $('bTip').style.display = 'none'; };
$('bBig').onclick = () => hit(0);
$('bNew').onclick = () => { bSeed++; dead.clear(); build(true); say(); bankDirty = true; };
$('bClear').onclick = () => { dead.clear(); saved = -1; res = null; say(); bankDirty = true; };
$('bRescue').onclick = () => { const b = EM.rescue(net, dead, bGet().fire); if (!b) return; saved = b.bank; res = EM.clear(net, dead, bGet().fire, saved); round = res.rounds.length - 1; $('bRescue').disabled = true; $('bSay').textContent = b.count < b.base ? `Save bank ${b.bank + 1} and ${b.base - b.count} fewer banks fail (${b.count} instead of ${b.base}). The rescue costs just ${pct(b.cost / net.ext.reduce((s, v) => s + v), 2)} of what all the banks hold.` : 'No single rescue helps. The damage comes from everywhere at once.'; bankDirty = true; };
const phaseW = work({ phase(d) { phase = d; drawPhase(); $('bPh').textContent = d.done < d.runs ? `Simulating crises: ${d.done * 384} of ${d.runs * 384}` : `Average of ${(d.runs * 384).toLocaleString('en')} simulated crises. Stronger red is worse. Click to jump there.`; } });
const askPhase = () => phaseW.postMessage({ type: 'phase', fire: bGet().fire, nz: 24, nc: 16, zmax: 12, cmax: 0.08 });
const ramp = t => { const w = rgb('--wash'), r = rgb('--red'); return u => mix(w, r, Math.min(1, u)); };
const drawPhase = plot('bPhase', () => { if (!phase) return; const c = ramp(), p = bGet(); return { h: 230, left: 40, x: [0, 12], y: [0, 0.08], fy: v => pct(v, 0), xl: 'loans per bank (up: thicker cushion)', img: paint(24, 16, (x, y) => c(phase.v[y * 24 + x])), dot: [p.z, p.cap], tip: (x, y) => `${pct(phase.v[Math.min(15, y / 0.005 | 0) * 24 + Math.min(23, x * 2 | 0)], 0)} of the others fail<br>${fmt(x)} loans, ${pct(y)} cushion`, pick: (x, y) => { $('bZ').value = Math.max(0.5, x); $('bC').value = Math.max(0.005, y); $('bZ').dispatchEvent(new Event('input', { bubbles: true })); $('bC').dispatchEvent(new Event('input', { bubbles: true })); } }; });
build(true); near('contagion', askPhase); hit(START.bank, true); round = still ? round : 0; let bankOpened = false;
EMAPI.replayBank = () => { bSeed = START.seed; build(true); hit(START.bank); };

/* ----------------------------------------------------------- Debt (Keen) */
const WR = [0.6, 0.98], DR = [0, 4], L0 = 0.9, YEARS = 80, FR = 12;
let kLater, kM, swarm = [], mine = null, start = [0.88, 3.4], basin = null, kT = 0;
const kv = { yaw: 0.7, pitch: 0.35, dirty: true }; drag($('keen'), kv);
const track = (k, s, yrs = YEARS) => { s = s.slice(); const o = [], q = 1 / FR; let bad = false; for (let i = 0; i < yrs * FR; i++) { o.push(s.slice()); let t = 0, n = 0; while (!bad && t < q && n++ < 4000) { const h = Math.min(q - t + 1e-9, k.dt(s)); k.rk4(s, h); t += h; if (!(s[2] < 10) || s[1] < 0.01) bad = true; } if (bad) break; } return o; };
const kGet = sliders('kCtl', [{ id: 'kR', key: 'r', name: 'Interest rate', h: 'What firms pay on what they owe', min: 0, max: 0.1, step: 0.005, v: 0.03, f: v => pct(v) }], () => { clearTimeout(kLater); kLater = setTimeout(keenNew, 60); });
function keenNew() {
  kM = new EM.Keen(kGet()); const r = EM.rng(5); swarm = [];
  for (let i = 0; i < 160; i++) { const s = [WR[0] + 0.37 * r(), L0, DR[0] + 4 * r()]; swarm.push({ p: track(kM, s), bad: kM.fate(...s) > 0 }); }
  basinW.postMessage({ type: 'basin', r: kM.r, nw: 72, nd: 48, l0: L0, wr: WR, dr: DR }); launch();
  const e = kM.eigen(), q = kM.equilibrium(), c = e.find(v => v[1]), m = Math.max(...e.map(v => v[0]));
  $('kEig').textContent = `The calm point sits at ${pct(q[0], 0)} wage share, ${pct(q[1], 0)} employment and debt of ${fmt(q[2], 2)} years’ output. ${m < 0 ? 'It is stable nearby' : 'It is unstable'}${c ? `, with cycles of about ${fmt(2 * Math.PI / Math.abs(c[1]))} years` : ''}. The rest of the map shows how far “nearby” reaches.`;
}
function launch() {
  const s = [start[0], L0, start[1]], f = kM.fate(...s); mine = { p: track(kM, s, 120), f }; kT = 0;
  $('kSay').textContent = f ? `Workers get ${pct(s[0], 0)} of output and debt is ${fmt(s[2])} years of it. ${f < 15 ? 'The first boom overheats: firms run out of workers, wages explode and it collapses after' : 'Each boom and bust hits harder than the last, until it collapses after'} ${Math.round(f)} years.` : `Workers get ${pct(s[0], 0)} of output and debt is ${fmt(s[2])} years of it. The swings shrink and it settles down.`; drawBasin(); drawKT();
}
const basinW = work({ basin(d) { basin = d.v; drawBasin(); } });
const drawBasin = plot('kMap', () => { if (!basin) return; const w = rgb('--wash'), b = rgb('--blue'), r = rgb('--red'), bg = rgb('--bg'); return { h: 230, left: 34, x: WR, y: DR, fx: v => pct(v, 0), xl: 'workers’ share at the start (up: more debt)', key: '<span><i class="dot" style="background:var(--blue)"></i>settles</span><span><i class="dot" style="background:var(--red)"></i>collapses, stronger is sooner</span>', img: paint(72, 48, (x, y) => { const v = basin[y * 72 + x]; return v < 0 ? w : v === 0 ? b : mix(r, bg, Math.min(0.7, v / 130)); }), dot: start, tip: (x, y) => { const v = kM.fate(x, L0, y); return v ? `collapses in ${Math.round(v)} years` : 'settles'; }, pick: (x, y) => { start = [x, y]; launch(); } }; });
const drawKT = plot('kTime', () => mine && ({ h: 230, now: 1, x: [0, Math.max(10, Math.min(120, mine.p.length / FR))], y: [0, 1.4], fy: v => pct(v, 0), xl: 'years', tx: v => 'Year ' + fmt(v), lines: [{ name: 'People with jobs', c: '--blue', p: mine.p.map((s, i) => [i / FR, s[1]]) }, { name: 'Workers’ share of output', c: '--red', p: mine.p.map((s, i) => [i / FR, s[0]]) }] }));
function drawKeen(dt) {
  if (!still) kT += dt * 7; else kT = 60;
  const cyc = mine.p.length / FR + 3, now = kT % cyc, T = now * FR; drawKT.now(Math.min(now, (mine.p.length - 1) / FR)); const [g, W, Hh] = canvas2d($('keen')), blue = rgb('--blue'), red = rgb('--red'), ink = rgb('--ink'), soft = rgb('--soft'), css = (c, a) => `rgba(${c.map(Math.round)},${a})`;
  const S = Math.min(W * 0.6, Hh * 0.62), cy = Math.cos(kv.yaw), sy = Math.sin(kv.yaw), sp = Math.sin(kv.pitch), cp = Math.cos(kv.pitch);
  const P = s => { const x = Math.max(-0.2, Math.min(1.15, (s[0] - 0.3) / 0.9)) - 0.5, z = Math.max(0, (s[1] - 0.5) / 0.5) - 0.5, y = Math.max(-0.1, Math.min(1.05, s[2] / 5)) - 0.5, d = x * sy + z * cy; return [W / 2 + (x * cy - z * sy) * S, Hh / 2 - (y * cp - d * sp) * S]; };
  const seg = (a, b, c, w) => { a = P(a); b = P(b); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  const lo = [0.3, 0.5, 0], hi = [1.2, 1, 5]; for (let a = 0; a < 3; a++) for (let m = 0; m < 4; m++) { const p = lo.slice(), q = lo.slice(), [b, c] = [0, 1, 2].filter(v => v !== a); p[b] = q[b] = m & 1 ? hi[b] : lo[b]; p[c] = q[c] = m & 2 ? hi[c] : lo[c]; q[a] = hi[a]; seg(p, q, css(soft, 0.3), 1); }
  g.font = '14px Literata,Georgia,serif'; g.fillStyle = css(soft, 1); g.textAlign = 'center'; const lab = (t, p, dy) => { const q = P(p); g.fillText(t, Math.max(50, Math.min(W - 50, q[0])), Math.min(Hh - 4, q[1] + dy)); };
  lab('workers’ share', [0.75, 0.5, 0], 22); lab('jobs', [1.2, 0.75, 0], 22); lab('debt', [0.3, 0.5, 5], -10);
  const trail = (p, c, n, w) => { const e = Math.min(p.length - 1, Math.floor(T)); g.lineWidth = w; let a = P(p[Math.max(0, e - n)]); for (let i = Math.max(1, e - n + 1); i <= e; i++) { const b = P(p[i]); g.strokeStyle = css(c, 0.08 + 0.7 * (1 - (e - i) / n)); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); a = b; } const h = P(p[e]); g.fillStyle = css(c, 1); g.beginPath(); g.arc(...h, w + 0.8, 0, 7); g.fill(); };
  for (const s of swarm) trail(s.p, s.bad ? red : blue, 40, 1.3);
  if (mine) trail(mine.p, ink, 260, 3);
}
EMAPI.launch = (w, d) => { start = [w, d]; launch(); };
keenNew();

/* ----------------------------------------------------------------- Chaos */
const BL = 2, BH = 4.2; let bif = null, ly = null, beta = 2.8, ser = [], xLater;
const lyW = work({ lyap(d) { ly = d.v; drawLy(); chaosSay(); } });
const xGet = sliders('xCtl', [
  { id: 'xB', key: 'beta', name: 'How fast traders switch sides', h: 'Slow is loyal, fast is chasing whatever just worked', min: BL, max: BH, step: 0.01, v: beta, f: v => fmt(v, 2) },
  { id: 'xG', key: 'g', name: 'How hard trend followers push', min: 1.12, max: 1.4, step: 0.01, v: 1.2, f: v => fmt(v, 2) },
  { id: 'xC', key: 'C', name: 'Cost of doing research', min: 0.6, max: 1.4, step: 0.05, v: 1, f: v => fmt(v, 2) },
], (p, k) => { beta = p.beta; if (k !== 'beta') { bif = null; clearTimeout(xLater); xLater = setTimeout(deep, 120); } one(); });
const deep = () => { if ($('xBif').clientWidth) { if (!bif) bifNew(); drawAttr(); } };
function bifNew() {
  const { g, C } = xGet(), nx = Math.min(900, Math.max(320, $('xBif').clientWidth)), ny = 300, D = new Float32Array(nx * ny); let top = 0.2; const all = [];
  for (let i = 0; i < nx; i++) { const m = new EM.BH({ g, C, beta: BL + (BH - BL) * i / (nx - 1) }); for (const s of [1, -1]) { let a = 0.4 * s, b = 0.39 * s, c = 0.38 * s; const o = new Float32Array(1100); for (let t = 0; t < 1900; t++) { const x = m.next(a, b, c); c = b; b = a; a = x; if (t >= 800) { o[t - 800] = x; if (Math.abs(x) > top) top = Math.abs(x); } } all.push([i, o]); } }
  top = Math.min(4, top * 1.06); for (const [i, o] of all) for (const x of o) { const y = Math.floor((x / top + 1) / 2 * ny); if (y >= 0 && y < ny) D[y * nx + i]++; }
  bif = { D, nx, ny, top }; ly = null; lyW.postMessage({ type: 'lyap', g, C, n: 400, lo: BL, hi: BH }); drawBif();
}
let bifImg = null, bifKey = null;
const drawBif = plot('xBif', () => { if (!bif) return; const ink = rgb('--ink'), key = bif.top + '/' + bif.nx + ink; if (bifKey !== key || bifImg?.b !== bif) { const bg = rgb('--bg'), bl = rgb('--blue'); bifImg = { b: bif, s: paint(bif.nx, bif.ny, (x, y) => { const v = bif.D[y * bif.nx + x]; if (!v) return bg; const t = Math.min(1, 0.25 + Math.log1p(v) / 4.2); return t < 0.6 ? mix(bg, bl, t / 0.6) : mix(bl, ink, (t - 0.6) / 0.4); }) }; bifKey = key; } return { h: Math.max(260, Math.min(400, innerWidth * 0.36)), left: 46, x: [BL, BH], y: [-bif.top, bif.top], fx: v => fmt(v), fy: v => fmt(v), xl: 'speed of switching (up: price above true value)', img: bifImg.s, smooth: 1, vline: beta, vc: '--red', tip: x => 'Speed ' + fmt(x, 2), pick: pickB }; });
const pickB = x => { $('xB').value = x; $('xB').dispatchEvent(new Event('input', { bubbles: true })); };
const drawLy = plot('xLy', () => ly && ({ h: 130, x: [BL, BH], y: [Math.max(-0.12, Math.min(...ly)) * 1.05, Math.max(0.03, ...ly) * 1.2], fx: v => fmt(v), fy: v => fmt(v, 2), xl: 'Lyapunov exponent: chaos above zero', vline: beta, vc: '--red', tx: v => 'Speed ' + fmt(v, 2), ft: v => fmt(v, 3), pick: pickB, lines: [{ name: 'Exponent', c: '--blue', w: 1.6, p: Array.from(ly, (v, i) => [BL + (BH - BL) * i / 399, v]) }] }));
function one() {
  const m = new EM.BH(xGet()); let a = 0.4, b = 0.39, c = 0.38; ser = []; for (let t = 0; t < 9000; t++) { const n = m.share(a, b, c), x = m.next(a, b, c); if (t >= 1000) ser.push([x, n]); c = b; b = a; a = x; }
  drawBif(); drawLy(); drawSer(); drawSh(); drawAttr(); chaosSay();
}
function chaosSay() {
  const l = new EM.BH(xGet()).lyapunov(8000, 2000), s = ser.map(v => v[0]), rng = Math.max(...s) - Math.min(...s);
  $('xSay').textContent = Math.max(...s.map(Math.abs)) < 1e-3 ? 'The price sits calmly at its true value. Trend followers never earn enough to take over.' : rng < 1e-3 ? `The price is stuck ${s[0] > 0 ? 'above' : 'below'} its true value, and stays there. Everyone keeps believing because everyone else does. Now make traders switch faster.` : l > 0.003 ? `Bubble, crash, repeat, and never quite the same twice. This is chaos: a tiny difference today doubles about every ${Math.round(Math.LN2 / l)} days, so nobody can forecast far ahead.` : 'The price swings in a steady rhythm. It looks wild, but you could predict it.';
}
const serie = (k, o) => () => ser.length && ({ x: [0, 200], xl: 'days', tx: v => 'Day ' + v, ft: v => k ? pct(v, 0) : fmt(v, 2), lines: [{ name: '', c: k ? '--blue' : '--red', w: 1.8, p: ser.slice(0, 201).map((v, i) => [i, v[k]]) }], ...o() });
const drawSer = plot('xSer', serie(0, () => { const v = ser.slice(0, 201).map(s => s[0]), m = Math.max(0.1, ...v.map(Math.abs)) * 1.1; return { h: 190, y: [Math.min(...v) < -0.02 ? -m : -0.05 * m, m], fy: v => fmt(v) }; }));
const drawSh = plot('xSh', serie(1, () => ({ h: 130, y: [0, 1.02], fy: v => pct(v, 0) })));
function drawAttr() {
  const [g, W, Hh] = canvas2d($('attr')), m = Math.max(0.1, ...ser.map(s => Math.abs(s[0]))) * 1.08, lo = Math.min(...ser.map(s => s[0])) < -0.02 ? -m : 0, X = v => (v - lo) / (m - lo) * W, Y = v => Hh - (v - lo) / (m - lo) * Hh;
  g.strokeStyle = `rgb(${rgb('--line')})`; g.strokeRect(0.5, 0.5, W - 1, Hh - 1); g.beginPath(); g.moveTo(X(lo), Y(lo)); g.lineTo(X(m), Y(m)); g.stroke();
  g.fillStyle = `rgba(${rgb('--red')},.55)`; for (let i = 1; i < ser.length; i++) g.fillRect(X(ser[i - 1][0]) - 0.7, Y(ser[i][0]) - 0.7, 1.5, 1.5);
}
one(); redraws.push(deep);

/* Trading game: each round is a fresh market from the same model */
let G = null; const money = v => '$' + Math.round(v).toLocaleString('en');
const drawG = plot('gCh', () => { const p = G ? G.p.slice(0, G.t + 1).map((v, i) => [i, v]) : [[0, 50], [1, 50]]; return { h: 220, left: 44, x: [0, 240], y: [40, Math.max(110, ...p.map(v => v[1] + 6))], fy: v => '$' + v, ft: v => '$' + fmt(v, 2), tx: v => 'Day ' + v, xl: 'days', key: '<span><i style="background:var(--red)"></i>share price</span><span><i style="background:var(--soft)"></i>what it is worth</span>', lines: [{ name: 'Price', c: '--red', p }, { name: 'Worth', c: '--soft', dash: 1, p: [[0, 50], [240, 50]] }] }; });
const worthNow = () => G.shares ? G.shares * G.p[G.t] : G.cash;
function gameShow() { $('gCash').textContent = money(worthNow()) + (G.shares ? ' in shares' : ' in cash'); $('gBuy').textContent = G.shares ? 'Sell' : 'Buy'; }
$('gGo').onclick = () => {
  const r = Math.random; let p = [];
  for (let go = 0; go < 80; go++) { // random market, opening as a bubble starts; keep one with at least two crashes
    const m = new EM.BH(go < 79 ? { beta: 3.6 + 0.3 * r(), g: 1.19 + 0.08 * r() } : { beta: 3.62 }), x = [0.4, 0.39, 0.38]; for (let t = 0; t < 3000; t++) x.push(m.next(x.at(-1), x.at(-2), x.at(-3)));
    let s = 900 + (r() * 1500 | 0); while (s < 2700 && !(x[s] > 0.12 && x[s - 1] <= 0.12)) s++;
    p = x.slice(s, s + 241).map(v => 50 + 25 * v); let falls = 0; for (let i = 8; i < 241; i++) if (p[i - 8] > 75 && p[i] < 58 && p[i - 1] >= 58) falls++;
    if (falls >= 2 && p.length === 241) break;
  }
  G = { p, t: 0, at: 0, cash: 1000, shares: 0, deals: 0, on: true }; $('gGo').disabled = true; $('gBuy').disabled = false; $('gSay').textContent = 'The market is open.'; gameShow(); drawG();
};
$('gBuy').onclick = () => { if (!G?.on) return; const x = G.p[G.t]; if (G.shares) { G.cash = G.shares * x; G.shares = 0; } else { G.shares = G.cash / x; } G.deals++; $('gSay').textContent = `${G.shares ? 'Bought' : 'Sold'} at $${fmt(x, 2)}.`; gameShow(); };
function gameTick(t) {
  if (!G?.on || t - G.at < 125) return; G.at = t; G.t++; gameShow(); drawG(); if (G.t < 240) return;
  G.on = false; $('gGo').disabled = false; $('gGo').textContent = 'Play again'; $('gBuy').disabled = true; let best = 1000; for (let i = 1; i <= 240; i++) best *= Math.max(1, G.p[i] / G.p[i - 1]);
  const you = worthNow(), hold = 1000 * G.p[240] / G.p[0];
  $('gCash').textContent = money(you); $('gSay').textContent = `${!G.deals ? 'You never traded, so you kept your $1,000. That beats plenty of people in a real bubble.' : you > 1000 ? 'You came out ahead.' : 'The bubble got you.'} Buying on day one and never selling gave ${money(hold)}. Perfect timing would have made ${money(best)}. Real traders also face surprises, fees and people faster than them.`;
}
drawG();

Object.assign(EMAPI, { $, sliders, plot, canvas2d, rgb, mix, on, person, fmt, pct, still, near, redraws, ser: () => ser, show: get => get.show() });

/* ---------------------------------------------------------------- Checks */
const num = v => v === 0 ? '0' : Math.abs(v) < 1e-4 ? v.toExponential(1).replace('-', '−') : String(+v.toPrecision(6));
$('ck').innerHTML = EM.checks.map(([n], i) => `<tr id="ck${i}"><td>${n}</td><td></td><td></td><td>waiting</td></tr>`).join('');
const checkW = work({ check(d) { const c = $('ck' + d.i).cells; c[1].textContent = num(d.got); c[1].dataset.l = 'Computed'; c[2].textContent = d.tol == null ? 'below ' + num(d.want) : num(d.want); c[2].dataset.l = 'Should be'; c[3].textContent = d.ok ? 'Holds' : 'Fails'; c[3].className = d.ok ? 'ok' : 'no'; } });
near('checks', () => checkW.postMessage({ type: 'checks' }));
document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { if (d.open) { redraws.forEach(f => f()); deep(); } }));

/* ------------------------------------------------------------------ Loop */
const theme = () => {
  const dark = rgb('--bg')[0] < 100; wantNight = dark ? 1 : 0; sky(wantNight); house.tint(dark ? [32, 58, 88] : [205, 222, 238], dark ? [74, 148, 220] : [48, 122, 188], dark ? [229, 72, 77] : [193, 18, 31]);
  bankDirty = true; redraws.forEach(f => f());
};
if (!city.gl) fail('The 3D maps need WebGL 2, which this browser has turned off. The charts still work.');
theme(); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
let width = innerWidth, rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { city.dirty = house.dirty = bankDirty = true; if (innerWidth !== width) { width = innerWidth; redraws.forEach(f => f()); } }, 80); });
document.fonts?.ready.then(() => redraws.forEach(f => f()));
let last = performance.now(), stepAt = 0;
(function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (t - last) / 1000 || 0)); last = t;
  if (on('cities')) { if (playing && !waiting && t - stepAt > 50) { waiting = true; stepAt = t; cityW.postMessage({ type: 'cityStep', steps: 1, dt: 6 }); } if (!still) { city.live = true; city.drive?.(dt); if (!city.held) city.yaw += dt * 0.035; } if (night !== wantNight) sky(still || Math.abs(wantNight - night) < 0.01 ? wantNight : night + (wantNight - night) * 0.05); city.zoom += (wantZoom - city.zoom) * (still ? 1 : 0.06); if (wantPitch != null) { city.pitch += (wantPitch - city.pitch) * (still ? 1 : 0.06); if (Math.abs(wantPitch - city.pitch) < 0.004) wantPitch = null; } if (Math.abs(city.zoom - wantZoom) > 0.002) city.dirty = true; city.frame(still ? 1 : 0.18); }
  if (on('households')) {
    if (replay >= 0 && path && t - repAt > 90) { repAt = t; $('hYr').value = replay; showYear(replay); drawPath(); replay = replay >= 74 ? -1 : replay + 1; }
    if ($('mapBox').hidden) { if (H) drawParade(); } else { house.frame(still ? 1 : 0.3); houseTags(); }
  }
  if (on('contagion')) {
    if (!bankOpened) { bankOpened = true; lastTick = t + 700; }
    if (res && saved < 0 && round < res.rounds.length - 1 && t - lastTick > 520) { lastTick = t; round++; say(); bankDirty = true; }
    if (bankDirty) { bankDirty = false; drawBank(); }
  }
  if (on('debt')) drawKeen(dt);
  if (on('prices')) { if (t - dayAt > (still ? 1200 : 620)) { dayAt = t; marketDay(); } mAge += dt; drawMarket(); }
  if (on('chaos')) gameTick(t);
})(last);
}
