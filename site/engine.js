/* Economy machine: the numerical core.
   Pure functions, no DOM. Runs in the page, in a Web Worker and in Node (see test.js). */
const EM = {};

EM.rng = seed => () => { // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ------------------------------------------------------------------ FFT */
EM.FFT2 = class {
  constructor(n) {
    this.n = n; this.bits = Math.log2(n);
    this.cos = new Float64Array(n / 2); this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / n); this.sin[i] = Math.sin(2 * Math.PI * i / n); }
    this.rev = new Uint16Array(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < this.bits; b++) if (i & (1 << b)) r |= 1 << (this.bits - 1 - b); this.rev[i] = r; }
    this.tr = new Float64Array(n); this.ti = new Float64Array(n);
  }
  line(re, im, off, stride, sign) {
    const { n, cos, sin, rev, tr, ti } = this;
    for (let i = 0; i < n; i++) { const k = off + rev[i] * stride; tr[i] = re[k]; ti[i] = im[k]; }
    for (let size = 2; size <= n; size *= 2) {
      const h = size / 2, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
        const c = cos[k], s = sign * sin[k], a = i + j, b = a + h;
        const xr = tr[b] * c - ti[b] * s, xi = tr[b] * s + ti[b] * c;
        tr[b] = tr[a] - xr; ti[b] = ti[a] - xi; tr[a] += xr; ti[a] += xi;
      }
    }
    for (let i = 0; i < n; i++) { const k = off + i * stride; re[k] = tr[i]; im[k] = ti[i]; }
  }
  run(re, im, inverse) {
    const n = this.n, s = inverse ? 1 : -1;
    for (let y = 0; y < n; y++) this.line(re, im, y * n, 1, s);
    for (let x = 0; x < n; x++) this.line(re, im, x, n, s);
    if (inverse) { const q = 1 / (n * n); for (let i = 0; i < n * n; i++) { re[i] *= q; im[i] *= q; } }
  }
};

/* ------------------------------------------- 1. Cities: Krugman on a torus
   Y = mu*L*w + (1-mu),  G^(1-s) = K*(L w^(1-s)),  w^s = K*(Y G^(s-1)),
   real wage = w G^-mu L^-psi,  dL/dt = L (real wage / average - 1).
   K is the freight kernel exp(-tau (s-1) distance), so "*" is an FFT convolution. */
EM.Cities = class {
  constructor(n = 128, p = {}, seed = 1) {
    this.n = n; this.fft = new EM.FFT2(n); const N = n * n;
    this.L = new Float64Array(N); this.w = new Float64Array(N).fill(1); this.G = new Float64Array(N).fill(1);
    this.real = new Float64Array(N); this.re = new Float64Array(N); this.im = new Float64Array(N);
    this.Z = new Float64Array(N); this.p = { mu: 0.4, sigma: 5, tau: 5, psi: 0.03 };
    this.set(p); this.reset(seed);
  }
  set(p) {
    Object.assign(this.p, p);
    const n = this.n, kap = this.p.tau * (this.p.sigma - 1), im = new Float64Array(n * n); let sum = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = Math.min(x, n - x) / n, dy = Math.min(y, n - y) / n;
      sum += this.Z[y * n + x] = Math.exp(-kap * Math.hypot(dx, dy));
    }
    for (let i = 0; i < n * n; i++) this.Z[i] /= sum;
    this.fft.run(this.Z, im, false);
  }
  reset(seed, amp = 0.02) {
    const r = EM.rng(seed); let s = 0; this.t = 0;
    for (let i = 0; i < this.L.length; i++) s += this.L[i] = 1 + amp * (r() - 0.5);
    for (let i = 0; i < this.L.length; i++) this.L[i] *= this.L.length / s;
    this.w.fill(1); this.G.fill(1);
  }
  /* Solve wages and price indices for the current population map. Returns the last residual. */
  market(tol = 1e-5, max = 60) {
    const { L, w, G, re, im, Z, fft } = this, { mu, sigma: s, psi } = this.p, N = L.length;
    let err = 1, it = 0;
    while (err > tol && it++ < max) {
      for (let i = 0; i < N; i++) {
        re[i] = L[i] * Math.pow(w[i], 1 - s);
        im[i] = (mu * L[i] * w[i] + 1 - mu) * Math.pow(G[i], s - 1);
      }
      fft.run(re, im, false);            // two real fields ride in one complex transform
      for (let i = 0; i < N; i++) { re[i] *= Z[i]; im[i] *= Z[i]; }
      fft.run(re, im, true);
      err = 0;
      for (let i = 0; i < N; i++) {
        const g = Math.pow(Math.max(re[i], 1e-12), 1 / (1 - s)), v = Math.pow(Math.max(im[i], 1e-12), 1 / s);
        err = Math.max(err, Math.abs(v - w[i]), Math.abs(g / G[i] - 1)); w[i] = v; G[i] = g;
      }
    }
    let avg = 0, tot = 0;
    for (let i = 0; i < N; i++) { this.real[i] = w[i] * Math.pow(G[i], -mu) * Math.pow(Math.max(L[i], 1e-9), -psi); avg += L[i] * this.real[i]; tot += L[i]; }
    this.avg = avg / tot; this.iters = it; return err;
  }
  step(dt, tol = 1e-4) {
    const N = this.L.length; this.market(tol, 12); let s = 0;
    for (let i = 0; i < N; i++) {
      const g = Math.max(-0.35, Math.min(0.35, dt * (this.real[i] / this.avg - 1)));
      s += this.L[i] = Math.max(1e-6, this.L[i] * Math.exp(g));
    }
    for (let i = 0; i < N; i++) this.L[i] *= N / s;
    this.t += dt;
  }
  /* Growth rate of a ripple whose kernel transform is Z, from linearising about the flat plain. */
  static growth(Z, { mu, sigma: s, psi }) {
    const w = Z * (mu - Z) / (s - mu * Z - (s - 1) * Z * Z);
    return w * (1 - mu * Z) + mu * Z / (s - 1) - psi;
  }
  dispersion() { // along one axis: wave count k = 1..n/3
    const out = []; for (let k = 1; k <= Math.min(32, this.n / 3); k++) out.push(EM.Cities.growth(this.Z[k], this.p)); return out;
  }
  brush(cx, cy, mode) {
    const n = this.n, R = 5; let s = 0;
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
      const i = ((cy + y + n) % n) * n + (cx + x + n) % n, g = Math.exp(-(x * x + y * y) / (R * R / 2));
      if (mode === 'raze') this.L[i] *= 1 - 0.995 * Math.min(1, g * 1.6); else this.L[i] += 14 * g;
    }
    for (const v of this.L) s += v;
    for (let i = 0; i < this.L.length; i++) this.L[i] = Math.max(1e-6, this.L[i] * this.L.length / s);
  }
  census() { // cities = local peaks at 3x average density or more
    const { n, L } = this, list = []; let c = 0, urban = 0, top = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = L[y * n + x]; if (v > 2) urban += v; if (v < 3) continue; top = Math.max(top, v);
      let peak = true;
      for (let j = -2; j <= 2 && peak; j++) for (let i = -2; i <= 2; i++) {
        const u = L[((y + j + n) % n) * n + (x + i + n) % n]; if (u > v || (u === v && (j < 0 || (j === 0 && i < 0)))) { peak = false; break; }
      }
      if (peak) { c++; list.push([x, y, v]); }
    }
    return { cities: c, urban: urban / (n * n), top, list };
  }
};

/* --------------- 2. Households: HJB + Fokker-Planck + market clearing
   Finite-volume upwind scheme after Achdou, Han, Lasry, Lions & Moll (2022). */
EM.House = class {
  constructor(p = {}) {
    this.na = 100; this.nz = 9; this.rho = 0.05; this.alpha = 0.36; this.delta = 0.06;
    this.amax = 160; this.p = { gamma: 2, risk: 0.6, tax: 0, wtax: 0, ...p };
    const { na, nz } = this, N = na * nz;
    this.a = Float64Array.from({ length: na }, (_, i) => this.amax * Math.pow(i / (na - 1), 2.6));
    // log income: Ornstein-Uhlenbeck, as a birth-death chain
    const th = 0.12, sd = this.p.risk, dx = 5 * sd / (nz - 1), D = th * sd * sd;
    const x = Array.from({ length: nz }, (_, j) => -2.5 * sd + j * dx);
    this.up = x.map((v, j) => j < nz - 1 ? Math.max(1e-4, D / dx / dx - th * v / 2 / dx) : 0);
    this.dn = x.map((v, j) => j > 0 ? Math.max(1e-4, D / dx / dx + th * v / 2 / dx) : 0);
    const pi = [1]; for (let j = 1; j < nz; j++) pi[j] = pi[j - 1] * this.up[j - 1] / this.dn[j];
    const tot = pi.reduce((s, v) => s + v); this.pi = pi.map(v => v / tot);
    const mean = x.reduce((s, v, j) => s + Math.exp(v) * this.pi[j], 0);
    this.z = x.map(v => Math.exp(v) / mean);
    this.inv = new Float64Array(N * nz); this.y = new Float64Array(N); this.B = new Float64Array(nz * nz);
  }
  prices(K, A = 1) {
    const { alpha: a, delta } = this, { tax, wtax } = this.p, w = (1 - a) * A * Math.pow(K, a);
    return { r: a * A * Math.pow(K, a - 1) - delta, w, T: tax * w + wtax * K, Y: A * Math.pow(K, a) };
  }
  /* Optimal consumption and upwind drift rates given V. */
  policy(V, q, c, pu, pd) {
    const { na, nz, a, z } = this, { gamma: g, tax, wtax } = this.p, r = q.r - wtax;
    for (let j = 0; j < nz; j++) {
      const inc = (1 - tax) * q.w * z[j] + q.T;
      for (let i = 0; i < na; i++) {
        const k = i * nz + j, m = inc + r * a[i]; let cc = m, s = 0;
        pu[k] = pd[k] = 0;
        if (i < na - 1) {
          const h = a[i + 1] - a[i], cf = Math.pow(Math.max((V[k + nz] - V[k]) / h, 1e-12), -1 / g);
          if (m - cf > 0) { s = m - cf; cc = cf; pu[k] = s / h; }
        }
        if (s === 0 && i > 0) {
          const h = a[i] - a[i - 1], cb = Math.pow(Math.max((V[k] - V[k - nz]) / h, 1e-12), -1 / g);
          if (m - cb < 0) { cc = cb; pd[k] = (cb - m) / h; }
        }
        c[k] = Math.max(cc, 1e-6);
      }
    }
  }
  /* Solve (shift*I - A) x = b, or with A transposed. Block Thomas: blocks are income states. */
  solve(shift, pu, pd, b, x, transpose) {
    const { na, nz: m, up, dn, inv, y, B } = this, mm = m * m;
    for (let i = 0; i < na; i++) {
      const o = i * m; B.fill(0);
      for (let j = 0; j < m; j++) {
        B[j * m + j] = shift + pu[o + j] + pd[o + j] + up[j] + dn[j];
        if (transpose) { if (j) B[j * m + j - 1] = -up[j - 1]; if (j < m - 1) B[j * m + j + 1] = -dn[j + 1]; }
        else { if (j) B[j * m + j - 1] = -dn[j]; if (j < m - 1) B[j * m + j + 1] = -up[j]; }
        y[o + j] = b[o + j];
      }
      if (i) {
        const q = (i - 1) * mm, e = o - m;
        for (let r = 0; r < m; r++) {
          const l = transpose ? pu[e + r] : pd[o + r]; if (!l) continue; let s = 0;
          for (let c = 0; c < m; c++) { const v = inv[q + r * m + c]; s += v * y[e + c]; B[r * m + c] -= l * v * (transpose ? pd[o + c] : pu[e + c]); }
          y[o + r] += l * s;
        }
      }
      for (let k = 0; k < m; k++) { // Gauss-Jordan in place; B is an M-matrix, so no pivoting
        const pv = 1 / B[k * m + k]; B[k * m + k] = 1;
        for (let c = 0; c < m; c++) B[k * m + c] *= pv;
        for (let r = 0; r < m; r++) if (r !== k) { const f = B[r * m + k]; if (!f) continue; B[r * m + k] = 0; for (let c = 0; c < m; c++) B[r * m + c] -= f * B[k * m + c]; }
      }
      inv.set(B, i * mm);
    }
    const t = new Float64Array(m);
    for (let i = na - 1; i >= 0; i--) {
      const o = i * m;
      for (let r = 0; r < m; r++) t[r] = y[o + r] + (i < na - 1 ? (transpose ? pd[o + m + r] : pu[o + r]) * x[o + m + r] : 0);
      for (let r = 0; r < m; r++) { let s = 0; for (let c = 0; c < m; c++) s += inv[i * mm + r * m + c] * t[c]; x[o + r] = s; }
    }
  }
  util(c) { const g = this.p.gamma; return Math.pow(c, 1 - g) / (1 - g); }
  hjb(q, V) {
    const { na, nz, a, z, rho } = this, N = na * nz, { tax } = this.p;
    if (!V) { V = new Float64Array(N); for (let k = 0; k < N; k++) V[k] = this.util((1 - tax) * q.w * z[k % nz] + q.T + 0.03 * a[(k / nz) | 0] + 0.05) / rho; }
    const c = new Float64Array(N), pu = new Float64Array(N), pd = new Float64Array(N), b = new Float64Array(N), X = new Float64Array(N);
    let err = 1, it = 0;
    while (err > 1e-8 && it++ < 60) {
      this.policy(V, q, c, pu, pd);
      for (let k = 0; k < N; k++) b[k] = this.util(c[k]) + V[k] / 1000;
      this.solve(0.001 + rho, pu, pd, b, X, false);
      err = 0; for (let k = 0; k < N; k++) { err = Math.max(err, Math.abs(X[k] - V[k]) / (1 + Math.abs(X[k]))); V[k] = X[k]; }
    }
    this.policy(V, q, c, pu, pd);
    return { V, c, pu, pd, it, err };
  }
  stationary(pu, pd, m) {
    const N = pu.length; m = m ? m.slice() : new Float64Array(N).fill(1 / N);
    const x = new Float64Array(N);
    for (let it = 0; it < 12; it++) {
      for (let k = 0; k < N; k++) m[k] *= 1e-5;
      this.solve(1e-5, pu, pd, m, x, true);
      let s = 0, e = 0; for (let k = 0; k < N; k++) s += x[k];
      for (let k = 0; k < N; k++) { const v = x[k] / s; e += Math.abs(v - m[k] * 1e5); m[k] = v; }
      if (e < 1e-10) break;
    }
    return m;
  }
  capital(m) { let s = 0; for (let k = 0; k < m.length; k++) s += m[k] * this.a[(k / this.nz) | 0]; return s; }
  /* General equilibrium: find K so that what households save is what firms use. */
  steady(warm) {
    const Kof = r => Math.pow(this.alpha / (r + this.delta), 1 / (1 - this.alpha));
    let V = warm && warm.V.slice(), m = warm && warm.m, S;
    const f = K => { const q = this.prices(K); S = this.hjb(q, V); V = S.V; m = this.stationary(S.pu, S.pd, m); return this.capital(m) - K; };
    let lo = Kof(this.rho + this.p.wtax - 5e-4), hi = lo * 1.5, flo = f(lo), fhi = f(hi), n = 2;
    while (fhi > 0 && n++ < 20) { lo = hi; flo = fhi; hi *= 1.4; fhi = f(hi); }
    let K = hi, fk = fhi, side = 0;
    while (Math.abs(fk) > 1e-7 * K && n++ < 80) { // Illinois false position
      K = (lo * fhi - hi * flo) / (fhi - flo); if (!(K > lo && K < hi)) K = (lo + hi) / 2;
      fk = f(K);
      if (fk > 0) { lo = K; flo = fk; if (side === 1) fhi /= 2; side = 1; } else { hi = K; fhi = fk; if (side === -1) flo /= 2; side = -1; }
    }
    const q = this.prices(K);
    return { K, ...q, V: V.slice(), m, c: S.c, pu: S.pu, pd: S.pd, gap: fk / K, evals: n };
  }
  marginal(m) { const o = new Float64Array(this.na); for (let k = 0; k < m.length; k++) o[(k / this.nz) | 0] += m[k]; return o; }
  inequality(m) {
    const g = this.marginal(m), K = this.capital(m), lorenz = [[0, 0]]; let F = 0, W = 0, area = 0;
    for (let i = 0; i < this.na; i++) { const f = g[i], w = g[i] * this.a[i] / K; area += f * (2 * W + w); F += f; W += w; lorenz.push([F, W]); }
    const share = q => { for (let i = 1; i < lorenz.length; i++) if (lorenz[i][0] >= q) { const [x0, y0] = lorenz[i - 1], [x1, y1] = lorenz[i]; return y0 + (y1 - y0) * (q - x0) / (x1 - x0 || 1); } return 1; };
    return { gini: 1 - area, top10: 1 - share(0.9), bottom50: share(0.5), broke: g[0], lorenz };
  }
  spendGini(m, c) {
    const o = Array.from(m, (v, k) => [c[k], v]).sort((a, b) => a[0] - b[0]); let tot = 0, W = 0, area = 0;
    for (const [x, v] of o) tot += x * v; for (const [x, v] of o) { const w = x * v / tot; area += v * (2 * W + w); W += w; }
    return 1 - area;
  }
  /* Remap everyone's wealth a -> fn(a), splitting mass between grid points so totals are exact. */
  remap(m, fn) {
    const { na, nz, a } = this, o = new Float64Array(m.length);
    for (let i = 0; i < na; i++) {
      const v = Math.min(this.amax, Math.max(0, fn(a[i]))); let k = 0; while (k < na - 2 && a[k + 1] < v) k++;
      const s = (v - a[k]) / (a[k + 1] - a[k]);
      for (let j = 0; j < nz; j++) { o[k * nz + j] += m[i * nz + j] * (1 - s); o[(k + 1) * nz + j] += m[i * nz + j] * s; }
    }
    return o;
  }
  /* Perfect-foresight path from distribution m0 to steady state S. tfp(t) gives productivity.
     Guess K(t); solve the HJB backwards, push the distribution forwards; correct; repeat. */
  transition(S, m0, tfp, onIter, nt = 110, T = 220) {
    const N = m0.length, t = Array.from({ length: nt + 1 }, (_, i) => T * Math.pow(i / nt, 2));
    const K0 = this.capital(m0); let K = t.map(s => S.K + (K0 - S.K) * Math.exp(-s / 12));
    const c = new Float64Array(N), b = new Float64Array(N);
    const PU = t.map(() => new Float64Array(N)), PD = t.map(() => new Float64Array(N)), M = t.map(() => new Float64Array(N));
    let V, err = 1, it = 0; const C = t.map(() => 0); M[0].set(m0);
    while (err > 1e-5 && it++ < 90) {
      V = S.V.slice();
      const X = new Float64Array(N);
      for (let n = nt - 1; n >= 0; n--) {
        const dt = t[n + 1] - t[n], q = this.prices(K[n], tfp(t[n]));
        this.policy(V, q, c, PU[n], PD[n]);
        for (let k = 0; k < N; k++) b[k] = this.util(c[k]) + V[k] / dt;
        this.solve(1 / dt + this.rho, PU[n], PD[n], b, X, false); V.set(X);
        PU[n].c = c.slice();
      }
      err = 0; const Kn = [K0];
      for (let n = 0; n < nt; n++) {
        const dt = t[n + 1] - t[n];
        for (let k = 0; k < N; k++) b[k] = M[n][k] / dt;
        this.solve(1 / dt, PU[n], PD[n], b, M[n + 1], true);
        Kn.push(this.capital(M[n + 1]));
      }
      for (let n = 1; n <= nt; n++) { err = Math.max(err, Math.abs(Kn[n] / K[n] - 1)); }
      K = K.map((v, n) => n ? v + 0.35 * (Kn[n] - v) : K0);
      if (onIter) onIter(it, err, t, K);
    }
    for (let n = 0; n < nt; n++) { let s = 0; const cc = PU[n].c; for (let k = 0; k < N; k++) s += cc[k] * M[n][k]; C[n] = s; }
    C[nt] = C[nt - 1];
    const Y = K.map((k, n) => this.prices(k, tfp(t[n])).Y), r = K.map((k, n) => this.prices(k, tfp(t[n])).r);
    return { t, K, C, Y, r, M, V0: V, it, err };
  }
  /* Permanent % change in consumption that is worth the same as moving from Va to Vb. */
  cev(Vb, Va) { return Math.pow(Vb / Va, 1 / (1 - this.p.gamma)) - 1; }
};

/* ------------- 3. Contagion: Eisenberg-Noe clearing with fire sales */
EM.network = (n, z, cap, seed, core = 0.6) => {
  const r = EM.rng(seed), ib = 0.2;
  // fitness makes a few banks far better connected than the rest
  const fit = Array.from({ length: n }, (_, i) => Math.pow((i + 1) / n, -core)), mean = fit.reduce((s, v) => s + v) / n;
  const lend = Array.from({ length: n }, () => []); // lend[i] = [borrower, amount]
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && r() < Math.min(1, z / (n - 1) * fit[i] * fit[j] / mean / mean)) lend[i].push([j, 0]);
  const owe = new Float64Array(n), size = fit.map(f => 0.45 + 0.55 * f / mean);
  lend.forEach((l, i) => l.forEach(e => { e[1] = ib * size[i] / l.length; owe[e[0]] += e[1]; }));
  const ext = new Float64Array(n), dep = new Float64Array(n), eq = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const ia = lend[i].length ? ib * size[i] : 0; let A = size[i];
    A = Math.max(A, (owe[i] + 0.05 * size[i]) / (1 - cap)); // room for deposits
    ext[i] = A - ia; eq[i] = cap * A; dep[i] = A - eq[i] - owe[i];
  }
  return { n, lend, owe, ext, dep, eq, size };
};
/* Picard iteration down from full repayment gives the greatest clearing vector. Each pass is a round.
   dead: banks whose outside assets are wiped out. saved: a bank topped up so it cannot fail. */
EM.clear = (net, dead, fire, saved = -1, keep = true) => {
  const { n, lend, owe, ext, dep } = net, pay = Float64Array.from(owe), fail = new Uint8Array(n), when = new Int16Array(n).fill(-1);
  const totalExt = ext.reduce((s, v) => s + v, 0), rounds = []; let q = 1, round = 0, err = 1;
  while (err > 1e-10 && round < 500) {
    err = 0; const next = new Float64Array(n), fresh = [];
    for (let i = 0; i < n; i++) {
      let inn = 0; for (const [j, v] of lend[i]) inn += v * (owe[j] ? pay[j] / owe[j] : 1);
      const val = (dead.has(i) ? 0 : ext[i] * q) + inn;
      const short = val < dep[i] + owe[i] - 1e-12;
      if (short && i !== saved && !fail[i]) { fail[i] = 1; when[i] = round; fresh.push(i); }
      next[i] = i === saved ? owe[i] : Math.min(owe[i], Math.max(0, val - dep[i])); // depositors are paid first
    }
    let sold = 0; for (let i = 0; i < n; i++) { if (fail[i] && !dead.has(i)) sold += ext[i]; err = Math.max(err, Math.abs(next[i] - pay[i])); pay[i] = next[i]; }
    const q2 = Math.exp(-fire * sold / totalExt); err = Math.max(err, Math.abs(q2 - q)); q = q2;
    if (keep && fresh.length) rounds.push({ fresh, q, round }); round++;
  }
  return { fail, when, pay, q, rounds, round, count: fail.reduce((s, v) => s + v, 0) };
};
/* Which single rescue prevents the most failures? Cost = the hole filled in that bank. */
EM.rescue = (net, dead, fire) => {
  const base = EM.clear(net, dead, fire, -1, false); let best = null;
  for (let i = 0; i < net.n; i++) if (base.fail[i] && !dead.has(i)) {
    const c = EM.clear(net, dead, fire, i, false); let inn = 0;
    for (const [j, v] of net.lend[i]) inn += v * (net.owe[j] ? c.pay[j] / net.owe[j] : 1);
    const cost = Math.max(0, net.dep[i] + net.owe[i] - net.ext[i] * c.q - inn);
    if (!best || c.count < best.count || (c.count === best.count && cost < best.cost)) best = { bank: i, count: c.count, cost, base: base.count };
  }
  return best;
};

/* ------------------------------------ 4. Keen's Minsky model of debt */
EM.Keen = class {
  constructor(p = {}) { Object.assign(this, { nu: 3, a: 0.025, b: 0.02, del: 0.01, r: 0.03, k0: -0.0065, k1: Math.exp(-5), k2: 20 }, p); const q = 1 - 0.04 ** 2; this.p0 = 0.04 / q; this.p1 = 0.04 ** 3 / q; }
  invest(pi) { return this.k0 + this.k1 * Math.exp(Math.min(this.k2 * pi, 12)); }
  f(w, l, d, o) {
    const pi = 1 - w - this.r * d, k = this.invest(pi), g = k / this.nu - this.del, e = 1 - Math.min(l, 0.9995);
    o[0] = w * (this.p1 / (e * e) - this.p0 - this.a); o[1] = l * (g - this.a - this.b); o[2] = d * (this.r - g) + k - (1 - w); return o;
  }
  rk4(s, h) {
    const k1 = [], k2 = [], k3 = [], k4 = [], [w, l, d] = s, c = v => Math.min(v, 0.9995);
    this.f(w, l, d, k1); this.f(w + h / 2 * k1[0], c(l + h / 2 * k1[1]), d + h / 2 * k1[2], k2);
    this.f(w + h / 2 * k2[0], c(l + h / 2 * k2[1]), d + h / 2 * k2[2], k3); this.f(w + h * k3[0], c(l + h * k3[1]), d + h * k3[2], k4);
    for (let i = 0; i < 3; i++) s[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    s[1] = c(s[1]); return s;
  }
  equilibrium() {
    const l = 1 - Math.sqrt(this.p1 / (this.p0 + this.a)), k = this.nu * (this.a + this.b + this.del), pi = Math.log((k - this.k0) / this.k1) / this.k2;
    const d = (k - pi) / (this.a + this.b); return [1 - pi - this.r * d, l, d]; // from d' = 0 with g = a+b
  }
  /* Characteristic polynomial of the 3x3 Jacobian, then its roots (Newton + quadratic). */
  eigen(eq = this.equilibrium()) {
    const J = [[], [], []], h = 1e-6;
    for (let j = 0; j < 3; j++) { const u = eq.slice(), v = eq.slice(); u[j] += h; v[j] -= h; const F = this.f(...u, []), G = this.f(...v, []); for (let i = 0; i < 3; i++) J[i][j] = (F[i] - G[i]) / 2 / h; }
    const [[a, b, c], [d, e, f], [g, hh, i]] = J, B = -(a + e + i), C = a * e + a * i + e * i - b * d - c * g - f * hh, D = -(a * (e * i - f * hh) - b * (d * i - f * g) + c * (d * hh - e * g));
    const P = x => ((x + B) * x + C) * x + D; let lo = -50, hi = 50; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (P(m) > 0) hi = m; else lo = m; }
    const x = (lo + hi) / 2, p = B + x, q = C + x * p, disc = p * p - 4 * q;
    return disc >= 0 ? [[x, 0], [(-p + Math.sqrt(disc)) / 2, 0], [(-p - Math.sqrt(disc)) / 2, 0]] : [[x, 0], [-p / 2, Math.sqrt(-disc) / 2], [-p / 2, -Math.sqrt(-disc) / 2]];
  }
  /* Step size shrinks where the wage curve blows up near full employment. */
  dt(s, acc = 0.05, max = 0.25) {
    const o = this.o || (this.o = []); this.f(s[0], s[1], s[2], o);
    return Math.min(max, acc / (Math.abs(o[0] / s[0]) + Math.abs(o[1]) / (1 - s[1]) + Math.abs(o[1] / s[1]) + Math.abs(o[2]) / (1 + Math.abs(s[2])) + 1e-9));
  }
  /* 0 = settles, otherwise the year the economy collapsed (debt past 10 years of output) */
  fate(w, l, d, T = 400, acc = 0.05) {
    const s = [w, l, d], q = this.equilibrium(); let t = 0, n = 0;
    while (t < T && n++ < 60000) {
      const h = this.dt(s, acc); this.rk4(s, h); t += h;
      if (!(s[2] < 10) || s[1] < 0.01 || !isFinite(s[0])) return t;
      if (Math.abs(s[0] - q[0]) + Math.abs(s[1] - q[1]) + Math.abs(s[2] - q[2]) < 0.004) return 0;
    }
    return 0;
  }
};

/* --------------------------- 5. Brock-Hommes: evolving beliefs, chaos */
EM.BH = class {
  constructor(p = {}) { Object.assign(this, { beta: 3.6, g: 1.2, R: 1.1, C: 1 }, p); }
  share(x1, x2, x3) { return 1 / (1 + Math.exp(-this.beta * ((x1 - this.R * x2) * this.g * x3 + this.C))); } // trend followers
  next(x1, x2, x3) { return this.share(x1, x2, x3) * this.g * x1 / this.R; }
  lyapunov(n = 6000, burn = 1500, x0 = 0.4) {
    let a = x0, b = x0 * 0.98, c = x0 * 0.97, u = 1, v = 0.3, w = 0.1, s = 0; const { g, R, beta } = this;
    for (let i = 0; i < n + burn; i++) {
      const m = this.share(a, b, c), k = g / R, dm = m * (1 - m) * beta * g, x = m * k * a;
      const y = k * m * u + k * a * dm * (c * u - R * c * v + (a - R * b) * w);
      w = v; v = u; u = y; const l = Math.hypot(u, v, w) || 1e-300; u /= l; v /= l; w /= l; if (i >= burn) s += Math.log(l);
      c = b; b = a; a = x;
      if (Math.abs(a) < 1e-9) { a = 1e-9; }
    }
    return s / n;
  }
};

/* ------------------- 6. A market: shops post prices, buyers shop around
   Nobody knows supply or demand. A shop that sells out nudges its price up; one that
   doesn't nudges it down, but never below its cost plus tax. */
EM.Market = class {
  constructor(p = {}, seed = 1, n = 36) { this.n = n; this.r = EM.rng(seed); this.p = { want: 0, cost: 0, tax: 0, cap: 10 }; this.set(p); this.ask = this.c.map(c => c + 0.5 + 4 * this.r()); this.days = 0; }
  set(p) {
    Object.assign(this.p, p); const { n } = this, { want, cost } = this.p;
    this.v = Array.from({ length: n }, (_, i) => 9.5 + want - 8 * (i + 0.5) / n); this.c = Array.from({ length: n }, (_, i) => 1 + cost + 7.2 * (i + 0.5) / n);
  }
  theory() { // where the two sorted lines cross
    const { n, v, c } = this, { tax, cap } = this.p; let q = 0; while (q < n && v[q] >= c[q] + tax) q++;
    const lo = Math.max(q ? c[q - 1] + tax : 0, v[q] ?? 0), hi = Math.min(q ? v[q - 1] : 10, (c[q] ?? 99) + tax), price = (lo + hi) / 2;
    const free = price; if (price > cap) { q = Math.min(q, c.filter(x => x + tax <= cap).length); return { q, price: cap, free, short: v.filter(x => x >= cap).length - q }; }
    return { q, price, free, short: 0 };
  }
  day() {
    const { n, v, c, ask, r } = this, { tax, cap } = this.p, sold = new Array(n).fill(-1), got = new Array(n).fill(-1), trades = [];
    for (let j = 0; j < n; j++) ask[j] = Math.min(cap, Math.max(ask[j], c[j] + tax));
    const open = []; for (let j = 0; j < n; j++) if (c[j] + tax <= cap + 1e-9) open.push(j);
    for (let round = 0; round < 3; round++) {
      const q = v.map((_, i) => i).filter(i => got[i] < 0); for (let i = q.length - 1; i > 0; i--) { const k = r() * (i + 1) | 0; [q[i], q[k]] = [q[k], q[i]]; }
      for (const i of q) {
        if (!open.length) break; let b = -1; for (let k = 0; k < 7; k++) { const o = r() * open.length | 0; if (b < 0 || ask[open[o]] < ask[open[b]]) b = o; }
        const j = open[b]; if (ask[j] <= v[i]) { got[i] = j; sold[j] = i; trades.push([i, j, ask[j], round]); open.splice(b, 1); }
      }
      for (const j of open) ask[j] = Math.max(c[j] + tax, ask[j] * (1 - 0.05 * r())); // end-of-day discounts
    }
    let sum = 0, worth = 0; for (const [i, j, x, round] of trades) { sum += x; worth += v[i] - c[j]; ask[j] = Math.min(cap, x * (1 + (round ? 0 : 0.012) * r())); } // sold out early: nudge up
    const price = trades.length ? sum / trades.length : NaN; let short = 0; for (let i = 0; i < n; i++) if (got[i] < 0 && v[i] >= price) short++;
    this.days++; return { price, trades, got, sold, worth, short, q: trades.length };
  }
};

/* ------------------- 7. Trade: two islands, fish and bread (Ricardo)
   One meal = one fish + one loaf. Swift's 9 workers land 6 fish or bake 3 loaves each;
   Steady's 18 land 1 fish or bake 2 loaves. rate = fish paid per loaf. */
EM.ISLES = [{ n: 9, fish: 6, loaf: 3 }, { n: 18, fish: 1, loaf: 2 }];
EM.trade = (bakers, rate, open) => {
  const o = EM.ISLES.map((s, i) => ({ fish: (s.n - bakers[i]) * s.fish, loaf: bakers[i] * s.loaf })), alone = o.map(v => Math.min(v.fish, v.loaf));
  const want = (o[0].fish - o[0].loaf) / (1 + rate), give = (o[1].loaf - o[1].fish) / (1 + rate); // each side trades until its fish match its loaves
  const x = open && want * give > 0 ? Math.sign(want) * Math.min(Math.abs(want), Math.abs(give)) : 0;
  const have = [{ fish: o[0].fish - rate * x, loaf: o[0].loaf + x }, { fish: o[1].fish + rate * x, loaf: o[1].loaf - x }];
  return { made: o, alone, have, loaves: x, fish: rate * x, meals: have.map(v => Math.min(v.fish, v.loaf)) };
};
/* ------------------- 8. A shared lake (Gordon-Schaefer, with a point of no return) */
EM.Lake = class {
  constructor(p = {}) { this.p = { limit: 99, fee: 0 }; Object.assign(this.p, p); this.fish = 1000; this.boats = 5; this.year = 0; this.total = 0; this.last = 0; this.profit = 0; }
  year1(steps = 20) {
    const h = 1 / steps, q = 0.01, K = 1000, A = 150; let c = 0;
    for (let i = 0; i < steps; i++) {
      const F = this.fish, land = q * this.boats * F, grow = 0.6 * F * (1 - F / K) * (F - A) / (F + A), pay = q * F - 2.5 - this.p.fee; // each boat: catch minus running costs
      this.fish = Math.max(0, F + h * (grow - land)); if (this.fish < 4) this.fish = 0; c += h * land; this.profit = pay;
      this.boats = Math.max(this.fish > 0 ? 1 : 0, Math.min(this.p.limit, this.boats + h * 0.35 * this.boats * Math.max(-1, Math.min(1.2, pay / 2.5))));
    }
    this.year++; this.total += c; this.last = c; return this;
  }
};
/* ------------------- 9. Trust: the spatial prisoner's dilemma (Nowak & May 1992)
   Two honest neighbours earn 1 each. A cheat earns b from an honest one, who gets 0.
   Then everyone copies whoever did best nearby. */
EM.Trust = class {
  constructor(n = 151, b = 1.85) { this.n = n; this.b = b; this.mix = false; this.s = new Uint8Array(n * n).fill(1); this.was = this.s.slice(); this.pay = new Float64Array(n * n); this.round = 0; this.r = EM.rng(3); }
  one() { this.s.fill(1); this.s[(this.n * this.n - 1) / 2] = 0; this.was.set(this.s); this.round = 0; }
  random(p) { for (let i = 0; i < this.s.length; i++) this.s[i] = this.r() < p ? 0 : 1; this.was.set(this.s); this.round = 0; }
  step() {
    const { n, s, pay, b, mix, r } = this, N = n * n, at = (x, y) => ((y + n) % n) * n + (x + n) % n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let c = 0; if (mix) { c = s[y * n + x]; for (let k = 0; k < 8; k++) c += s[r() * N | 0]; } else for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) c += s[at(x + i, y + j)]; pay[y * n + x] = s[y * n + x] ? c : b * c; }
    const o = new Uint8Array(N);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let k = y * n + x, best = k; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = mix ? r() * N | 0 : at(x + i, y + j); if (pay[q] > pay[best]) best = q; } o[k] = s[best]; }
    this.was = s; this.s = o; this.round++;
  }
  honest() { let c = 0; for (const v of this.s) c += v; return c / this.s.length; }
};
/* ------------------- 10. A central bank: spending, prices and what people expect */
EM.Bank = class {
  constructor(seed = 1) { const r = EM.rng(seed); this.q = 0; this.gap = 0; this.inf = 2; this.exp = 2; this.price = 100; this.noise = Array.from({ length: 80 }, () => [(r() - 0.5) * 0.5, (r() - 0.5) * 0.4]); this.oil = 5 + (r() * 4 | 0); this.slump = 25 + (r() * 5 | 0); }
  jobless() { return Math.max(1.5, 5 - 0.6 * this.gap); }
  step(rate) {
    const [a, b] = this.noise[this.q], oil = this.q >= this.oil && this.q < this.oil + 4 ? 2.2 : 0, slump = this.q >= this.slump && this.q < this.slump + 3 ? -1.5 : 0;
    this.gap = 0.8 * this.gap - 0.22 * (rate - this.exp - 1) + slump + a; // dear loans slow spending
    this.inf = this.exp + 0.22 * this.gap + oil + b;                      // a hot economy pushes prices up
    this.exp += 0.55 * (0.8 * this.inf + 0.4 - this.exp);                 // people expect more of what they just saw
    this.price *= 1 + this.inf / 400; this.q++; return this;
  }
  static rule(b) { return Math.max(0, Math.min(15, 3 + 1.6 * (b.inf - 2) + 0.5 * b.gap)); } // a Taylor rule
};

/* ------------------- 11. Sellers on a beach (Hotelling 1929): 100 people, each buys from whoever is closest */
EM.Beach = class {
  constructor(n = 2) { this.reset(n); }
  reset(n) { this.x = Array.from({ length: n }, (_, i) => 100 * (i + 0.5) / n); this.turn = 0; this.moves = 0; return this; }
  static split(x) { const got = x.map(() => 0), who = []; let walk = 0; for (let p = 0; p < 100; p++) { let d = 1e9, w = []; x.forEach((v, i) => { const u = Math.abs(v - p - 0.5); if (u < d - 1e-9) { d = u; w = [i]; } else if (u < d + 1e-9) w.push(i); }); w.forEach(i => { got[i] += 1 / w.length; }); who.push(w[p % w.length]); walk += d / 100; } return { got, who, walk }; }
  step(size = 3) { // one seller looks along the whole beach for the busiest free spot, then heads that way
    const i = this.turn++ % this.x.length, x = this.x.slice(), old = x[i]; let best = EM.Beach.split(x).got[i] + 0.01, to = old;
    for (let p = 0; p <= 100; p++) { if (this.x.some((v, j) => j !== i && Math.abs(v - p) < 0.9)) continue; x[i] = p; const g = EM.Beach.split(x).got[i]; if (g > best) { best = g; to = p; } }
    this.x[i] = old + Math.max(-size, Math.min(size, to - old)); if (to !== old) this.moves++; return this;
  }
};
/* ------------------- 12. Growth (Solow 1956): save to build machines, or find better ideas. Income per person, 0 to 100 years */
EM.grow = (save, ideas, years = 100) => {
  const c = 10000 / Math.sqrt(0.2 / 0.07), out = []; let k = (0.2 / 0.07) ** 1.5, A = 1; const m = 50;
  for (let i = 0; i <= years * m; i++) { const y = A ** (2 / 3) * k ** (1 / 3); if (i % m === 0) out.push(c * y); k += (save * y - 0.06 * k) / m; A *= Math.exp(ideas / m); }
  return out;
};

/* =================================================== Behaviour, finance, complexity */
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const Phi = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), p = Math.exp(-x * x / 2) / 2.50662827463 * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; };
EM.Phi = Phi;
/* 13. Myopic loss aversion (Benartzi and Thaler 1995): one market, 40 years of 252 days, seen in chunks */
EM.market40 = (seed = 5) => { const r = EM.rng(seed), d = new Float32Array(252 * 40); for (let i = 0; i < d.length; i++) d[i] = 0.06 / 252 + 0.16 / Math.sqrt(252) * gauss(r); return d; };
EM.looks = (d, m, lambda) => { let bad = 0, felt = 0, n = 0; const v = []; for (let i = 0; i < d.length; i += m) { let s = 0; for (let j = i; j < i + m; j++) s += d[j]; const g = Math.exp(s) - 1; v.push(s); if (g < 0) bad++; felt += g < 0 ? lambda * g : g; n++; } return { v, bad: bad / n, felt: felt / n, n }; };
/* 14. Putting it off (O'Donoghue and Rabin 1999). The form costs between 0.5 and 1 of effort today; waiting costs 0.005 a day.
   A patient person acts when today's effort is below c*. A present-biased one wants it to be below bias times c*. */
EM.Later = class {
  constructor(mode = 'form', avg = 0.85, seed = 4) { const r = EM.rng(seed); this.r = r; this.mode = mode; this.day = 0; this.cut = 0.5 + Math.sqrt(2 * 0.005 * 0.5); this.p = Array.from({ length: 100 }, (_, i) => ({ u: r(), wants: i % 10 !== 7, in: mode === 'auto', saved: 0 })); this.set(avg); }
  set(avg) { for (const q of this.p) q.bias = Math.max(0.3, Math.min(1, avg + (q.u - 0.5) * 0.5)); }
  step() { this.day++; for (const q of this.p) { const wrong = q.in !== q.wants; if (wrong) { const c = 0.5 + this.r() * 0.5; if (c < (this.mode === 'later' ? 1 : q.bias) * this.cut) q.in = q.wants; } if (q.in) q.saved++; } return this; }
  count() { return this.p.filter(q => q.in).length; }
};
/* 15. Herding (Bikhchandani, Hirshleifer and Welch 1992). Everyone has a hint that is right with chance p, and sees earlier choices */
EM.herd = (p, see, n, r) => { let lead = 0; const out = []; for (let i = 0; i < n; i++) { const hint = r() < p ? 1 : -1, c = see && Math.abs(lead) >= 2 ? Math.sign(lead) : hint; lead += c; out.push([hint, c, lead]); } return out; };
/* 16. Spreading risk (Markowitz 1952): futures for n shares, each 35% jumpy, sharing a quarter of their risk with the market */
EM.futures = (count = 260, seed = 9, T = 80) => { const r = EM.rng(seed), m = [], o = []; for (let i = 0; i < count; i++) { m.push(Float32Array.from({ length: T }, () => gauss(r))); o.push(Float32Array.from({ length: T }, () => gauss(r))); } return { m, o, T, count }; };
EM.spread = (F, n, vol = 0.35, shared = 0.25) => { const a = Math.sqrt(shared) * vol / 2, b = Math.sqrt((1 - shared) / n) * vol / 2; return F.m.map((z, i) => { let w = 100; const p = [w]; for (let t = 0; t < F.T; t++) { w *= Math.max(0.02, 1 + 0.02 + a * z[t] + b * F.o[i][t]); p.push(w); } return p; }); };
EM.risk = (n, vol = 0.35, shared = 0.25) => vol * Math.sqrt(shared + (1 - shared) / n);
/* 17. Pricing insurance on a share: a tree of ups and downs (Cox, Ross and Rubinstein 1979), and its limit (Black and Scholes 1973) */
EM.tree = (vol, K, n) => { const u = Math.exp(vol * Math.sqrt(1 / n)), d = 1 / u, q = (1 - d) / (u - d); let v = 0, w = (1 - q) ** n; const end = [], pr = []; for (let k = 0; k <= n; k++) { const s = 100 * u ** k * d ** (n - k); end.push(s); pr.push(w); v += w * Math.max(0, K - s); w *= (n - k) / (k + 1) * q / (1 - q); } return { q, end, pr, value: v }; };
EM.bsPut = (vol, K) => { const d1 = (Math.log(100 / K) + vol * vol / 2) / vol; return K * Phi(vol - d1) - 100 * Phi(-d1); };
/* 18. A good bet that ruins you (Kelly 1956, Peters 2019): heads +50%, tails -40% of what you stake */
EM.Ruin = class {
  constructor(n = 1000, seed = 2) { this.r = EM.rng(seed); this.n = n; this.t = 0; this.w = new Float64Array(n); } // w is log wealth relative to the start
  step(f) { const a = Math.log(1 + 0.5 * f), b = Math.log(1 - 0.4 * f); for (let i = 0; i < this.n; i++) this.w[i] += this.r() < 0.5 ? a : b; this.t++; return this; }
  below() { let c = 0; for (const v of this.w) c += v < -1e-9; return c / this.n; }
};
/* 19. Schelling's city (1971): people move only if too few of their neighbours are like them */
EM.City = class {
  constructor(w = 64, h = 40, empty = 0.1, seed = 3) { const r = this.r = EM.rng(seed); this.w = w; this.h = h; this.t = 0; this.g = Uint8Array.from({ length: w * h }, () => r() < empty ? 0 : r() < 0.5 ? 1 : 2); this.moved = 0; }
  like(i, me = this.g[i]) { const { w, h, g } = this, x = i % w, y = i / w | 0; let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const v = g[(y + b + h) % h * w + (x + a + w) % w]; if (v) { n++; s += v === me; } } return n ? s / n : 1; }
  step(want) { const free = [], sad = []; this.g.forEach((v, i) => { if (!v) free.push(i); else if (this.like(i) < want - 1e-9) sad.push(i); }); for (let i = sad.length - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0; [sad[i], sad[j]] = [sad[j], sad[i]]; } this.moved = 0; for (const i of sad) { if (!free.length) break; const me = this.g[i]; for (let k = 0; k < 12; k++) { const q = this.r() * free.length | 0, to = free[q]; this.g[i] = 0; if (this.like(to, me) >= want - 1e-9 || k === 11) { this.g[to] = me; free[q] = i; this.moved++; break; } this.g[i] = me; } } this.t++; return this; }
  stats(want) { let s = 0, n = 0, sad = 0; this.g.forEach((v, i) => { if (v) { const l = this.like(i); s += l; n++; sad += l < want - 1e-9; } }); return { alike: s / n, sad: sad / n }; }
};
/* 20. Avalanches (Bak, Tang and Wiesenfeld 1987; with firms and orders, Bak, Chen, Scheinkman and Woodford 1993) */
EM.Pile = class {
  constructor(n = 99, seed = 6) { this.n = n; this.r = EM.rng(seed); this.z = new Uint32Array(n * n); this.hot = []; this.size = 0; this.hit = new Uint8Array(n * n); }
  drop(i, k = 1) { this.z[i] += k; this.size = 0; this.hit.fill(0); if (this.z[i] > 3) this.hot = [i]; }
  wave() { const { n, z } = this, now = this.hot, next = new Set(); for (const i of now) { if (z[i] < 4) continue; const q = z[i] >> 2, x = i % n, y = i / n | 0; z[i] -= 4 * q; this.size += q; this.hit[i] = 1; const give = j => { z[j] += q; if (z[j] > 3) next.add(j); }; if (x) give(i - 1); if (x < n - 1) give(i + 1); if (y) give(i - n); if (y < n - 1) give(i + n); if (z[i] > 3) next.add(i); } this.hot = [...next]; return now; }
  settle() { while (this.hot.length) this.wave(); return this.size; }
  warm(k0 = 6000) { this.z.forEach((_, i) => { this.z[i] = 2 + (this.r() < 0.6); }); for (let k = 0; k < k0; k++) { this.drop(this.r() * this.n * this.n | 0); this.settle(); } return this; }
};
/* 21. The yard sale (Chakraborti 2002): fair coin flips, never for more than a slice of what the poorer one owns */
EM.Yard = class {
  constructor(n = 200, seed = 11) { this.n = n; this.r = EM.rng(seed); this.w = new Float64Array(n).fill(100); this.t = 0; }
  round(stake, tax) { const { n, w, r } = this; for (let k = 0; k < n / 2; k++) { const i = r() * n | 0, j = r() * n | 0; if (i === j) continue; const d = stake * Math.min(w[i], w[j]); if (r() < 0.5) { w[i] += d; w[j] -= d; } else { w[i] -= d; w[j] += d; } } if (tax) for (let i = 0; i < n; i++) w[i] += tax * (100 - w[i]); this.t++; }
  stats() { const s = [...this.w].sort((a, b) => b - a), T = this.n * 100, sum = k => s.slice(0, k).reduce((a, b) => a + b, 0) / T; return { top: s[0] / T, ten: sum(this.n / 10), poor: s.slice(this.n / 2).reduce((a, b) => a + b, 0) / T }; }
};

/* ------------------------------------------ Checks against known results */
EM.checks = [
  ['Shops that only guess still find the price where supply meets demand', () => { const m = new EM.Market(); let s = 0; for (let i = 0; i < 900; i++) { const d = m.day(); if (i >= 100) s += d.price / 800; } return [s, m.theory().price, 0.04]; }],
  ['Cheats and honest players settle at the published mix (Nowak and May)', () => { const t = new EM.Trust(121, 1.85); t.random(0.1); let s = 0; for (let i = 0; i < 260; i++) { t.step(); if (i >= 160) s += t.honest() / 100; } return [s, 12 * Math.log(2) - 8, 0.02]; }],
  ['No job split feeds the two islands better than trading where each gives up least', () => { let best = 0; for (let a = 0; a <= 9; a++) for (let b = 0; b <= 18; b++) best = Math.max(best, EM.trade([a, b], 1, true).meals.reduce((x, y) => x + y)); return [best, 42, 1e-9]; }],
  ['Two beach sellers drift to the middle, as Hotelling said', () => { const b = new EM.Beach(2); for (let i = 0; i < 200; i++) b.step(); return [(b.x[0] + b.x[1]) / 2, 50, 1]; }],
  ['Doubling saving lifts income by the square root of two, then stops helping', () => [EM.grow(0.4, 0.01, 200)[200] / EM.grow(0.2, 0.01, 200)[200], Math.SQRT2, 0.001]],
  ['Wrong crowds form as often as the herding formula says', () => { const r = EM.rng(1); let c = 0; for (let i = 0; i < 40000; i++) c += EM.herd(0.7, true, 40, r)[39][2] < 0; return [c / 40000, 0.09 / 0.58, 0.006]; }],
  ['A tree of tiny ups and downs prices insurance like Black and Scholes', () => [EM.tree(0.2, 100, 800).value, EM.bsPut(0.2, 100), 0.01]],
  ['A winning bet leaves the share of losers that counting coin flips predicts', () => { const g = new EM.Ruin(20000); for (let i = 0; i < 100; i++) g.step(1); let p = 0, c = 0.5 ** 100; for (let k = 0; k <= 100; k++) { if (k * Math.log(1.5) + (100 - k) * Math.log(0.6) < 0) p += c; c *= (100 - k) / (k + 1); } return [g.below(), p, 0.01]; }],
  ['The sand pile tunes itself to the known density of 17/8', () => { const p = new EM.Pile(99).warm(); let s = 0; for (const v of p.z) s += v; return [s / 9801, 2.125, 0.04]; }],
  ['Ripples on a flat plain grow at the rate the linear theory predicts', () => {
    const c = new EM.Cities(64, { mu: 0.4, sigma: 5, tau: 5, psi: 0.03 }), n = 64, k = 4, th = c.dispersion()[k - 1];
    for (let i = 0; i < n * n; i++) c.L[i] = 1 + 1e-4 * Math.cos(2 * Math.PI * k * (i % n) / n);
    const amp = () => { let s = 0; for (let i = 0; i < n * n; i++) s += c.L[i] * Math.cos(2 * Math.PI * k * (i % n) / n); return s; };
    const a0 = amp(); for (let i = 0; i < 40; i++) c.step(0.05, 1e-12); return [Math.log(amp() / a0) / 2, th, 0.01];
  }],
  ['Income earned across the plain equals goods bought', () => {
    const c = new EM.Cities(64, {}, 3); for (let i = 0; i < 200; i++) c.step(3); c.market(1e-11, 2000); let s = 0;
    for (let i = 0; i < c.L.length; i++) s += c.L[i] * c.w[i]; return [s / c.L.length, 1, 1e-6];
  }],
  ['Household savings equal the capital firms use', () => { const h = new EM.House({ tax: 0.2 }), s = h.steady(); return [h.capital(s.m), s.K, 1e-6]; }],
  ['Consumption plus replacement investment equals output', () => { const h = new EM.House(), s = h.steady(); let C = 0; for (let k = 0; k < s.m.length; k++) C += s.m[k] * s.c[k]; return [C + h.delta * s.K, s.Y, 1e-5]; }],
  ['Fearful savers push interest below the no-risk rate of 5%', () => { const h = new EM.House(), s = h.steady(); return [s.r, h.rho, null, s.r < h.rho]; }],
  ['Bank payments satisfy the Eisenberg–Noe fixed point', () => {
    const net = EM.network(60, 4, 0.04, 7), dead = new Set([0]), c = EM.clear(net, dead, 0.3); let e = 0;
    for (let i = 0; i < 60; i++) { let v = dead.has(i) ? 0 : net.ext[i] * c.q; for (const [j, x] of net.lend[i]) v += x * (net.owe[j] ? c.pay[j] / net.owe[j] : 1); e = Math.max(e, Math.abs(Math.min(net.owe[i], Math.max(0, v - net.dep[i])) - c.pay[i])); }
    return [e, 0, 1e-8];
  }],
  ['Keen’s stable point matches the published employment rate', () => [new EM.Keen().equilibrium()[1], 0.9686, 1e-3]],
  ['Prices leave fundamentals when switching speed passes ln 11', () => {
    let lo = 1, hi = 4; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, b = new EM.BH({ beta: m }); let x = [1e-3, 1e-3, 1e-3]; for (let k = 0; k < 40000; k++) x = [b.next(...x), x[0], x[1]]; if (Math.abs(x[0]) > 1e-3) hi = m; else lo = m; } return [(lo + hi) / 2, Math.log(11), 2e-3];
  }],
];
/* ---------------------------------------------------------------- Strategy, smoke, money, networks */
/* Traffic: two roads and a shortcut. x = drivers on [north, south, zigzag]; a crowded road takes (cars/100) minutes, a wide one always 45 */
EM.Roads = class {
  constructor(n = 4000) { this.n = n; this.toll = 0; this.open = false; this.x = [n * 0.62, n * 0.38, 0]; }
  times() { const [a, b, z] = this.x, t1 = (a + z) / 100, t2 = (b + z) / 100; return { t1, t2, t: [t1 + 45, 45 + t2, t1 + t2] }; }
  cost() { const t = this.times().t; return [t[0], t[1], this.open ? t[2] + this.toll : Infinity]; }
  mean() { const t = this.times().t; return this.x.reduce((s, v, i) => s + v * t[i], 0) / this.n; }
  day(rate = 0.12) { // each day some drivers on slower routes try the quickest one
    const c = this.cost(); if (!this.open && this.x[2]) { this.x[0] += this.x[2] / 2; this.x[1] += this.x[2] / 2; this.x[2] = 0; return; } const best = c.indexOf(Math.min(...c));
    for (let i = 0; i < 3; i++) if (i !== best && this.x[i] > 0) { const m = this.x[i] * Math.min(rate, rate * (c[i] - c[best]) / 4); this.x[i] -= m; this.x[best] += m; }
  }
  resize(n) { this.x = this.x.map(v => v * n / this.n); this.n = n; }
};
EM.gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/* Auction for a jar: everyone guesses, bids a bit less, the highest bid wins and pays it */
EM.auction = (n, sd, hold, r, worth = 100) => { const g = Array.from({ length: n }, () => Math.max(1, worth + sd * EM.gauss(r))), b = g.map(v => v * (1 - hold)), win = b.indexOf(Math.max(...b)); return { g, b, win, gain: worth - b[win] }; };
/* average of the highest of n normal draws, by integrating the exact density */
EM.topOf = n => { let s = 0; const h = 0.002; for (let x = -8; x < 8; x += h) s += x * n * EM.Phi(x) ** (n - 1) * Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * h; return s; };
/* Votes: people and candidates are points; everyone prefers whoever stands closer */
EM.crowd = (n, r) => Array.from({ length: n }, () => { const u = r(), [cx, cy, s] = u < 0.42 ? [0.27, 0.56, 0.1] : u < 0.8 ? [0.72, 0.46, 0.1] : [0.52, 0.5, 0.12]; return [Math.min(0.98, Math.max(0.02, cx + s * EM.gauss(r))), Math.min(0.96, Math.max(0.04, cy + 1.35 * s * EM.gauss(r)))]; });
EM.votes = (people, cand) => {
  const k = cand.length, first = Array(k).fill(0), pair = Array.from({ length: k }, () => Array(k).fill(0)), pick = [];
  for (const [x, y] of people) { const d = cand.map(([a, b]) => Math.hypot(a - x, (b - y) * 0.6)); let m = 0; for (let i = 1; i < k; i++) if (d[i] < d[m]) m = i; first[m]++; pick.push(m); for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (d[i] < d[j]) pair[i][j]++; }
  const most = first.indexOf(Math.max(...first)), order = first.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), [p, q] = [order[0][1], order[1][1]], runoff = pair[p][q] >= pair[q][p] ? p : q;
  let duel = -1; for (let i = 0; i < k; i++) if (pair[i].every((v, j) => j === i || v > pair[j][i])) duel = i;
  return { first, pair, pick, most, runoff, duel, final: [p, q] };
};
/* Matching: one side asks in order of preference, the other keeps its best offer so far */
EM.Match = class {
  constructor(n, r) { this.n = n; const list = () => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; this.A = Array.from({ length: n }, list); this.B = Array.from({ length: n }, list); const rank = L => L.map(l => { const o = []; l.forEach((v, i) => { o[v] = i; }); return o; }); this.ra = rank(this.A); this.rb = rank(this.B); this.next = Array(n).fill(0); this.a = Array(n).fill(-1); this.b = Array(n).fill(-1); this.asks = 0; }
  step() { const i = this.a.findIndex((v, k) => v < 0 && this.next[k] < this.n); if (i < 0) return null; const j = this.A[i][this.next[i]++], old = this.b[j]; this.asks++; if (old < 0 || this.rb[j][i] < this.rb[j][old]) { if (old >= 0) this.a[old] = -1; this.b[j] = i; this.a[i] = j; return { i, j, old, yes: true }; } return { i, j, old, yes: false }; }
  random(r) { const p = Array.from({ length: this.n }, (_, i) => i); for (let i = this.n - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } p.forEach((j, i) => { this.a[i] = j; this.b[j] = i; }); }
  unhappy() { const o = []; for (let i = 0; i < this.n; i++) for (let j = 0; j < this.n; j++) if (this.a[i] !== j && (this.a[i] < 0 || this.ra[i][j] < this.ra[i][this.a[i]]) && (this.b[j] < 0 || this.rb[j][i] < this.rb[j][this.b[j]])) o.push([i, j]); return o; }
  ranks() { let x = 0, y = 0, k = 0; this.a.forEach((j, i) => { if (j >= 0) { x += this.ra[i][j] + 1; y += this.rb[j][i] + 1; k++; } }); return [x / k, y / k]; }
};
/* Smoke: firm i can clean up at its own cost per tonne. A price makes the cheap ones clean; a rule makes all cut the same share */
EM.smoke = (cost, price, rule) => { const n = cost.length, on = cost.map(c => c < price), cut = on.filter(Boolean).length / n, spent = on.reduce((s, v, i) => s + (v ? cost[i] : 0), 0) / n, same = cut * cost.reduce((s, c) => s + c, 0) / n; return { cut, spent: rule ? same : spent, cheap: spent, same, each: cost.map((_, i) => rule ? 1 - cut : on[i] ? 0 : 1) }; };
/* Lending: each round people keep some as cash, the bank keeps some back and lends the rest */
EM.lend = (first, back, cash, n) => { const o = []; let m = first; for (let i = 0; i < n; i++) { o.push(m); m *= (1 - cash) * (1 - back); } return o; };
/* A growing network: each newcomer links to two others, picked by popularity or at random */
EM.Web = class {
  constructor(seed = 1, fame = true) { this.r = EM.rng(seed); this.fame = fame; this.deg = [2, 2, 2]; this.links = [[0, 1], [1, 2], [2, 0]]; this.ends = [0, 1, 1, 2, 2, 0]; }
  add() { const id = this.deg.length, to = new Set(); while (to.size < 2) to.add(this.fame ? this.ends[this.r() * this.ends.length | 0] : this.r() * id | 0); this.deg.push(0); for (const j of to) { this.links.push([id, j]); this.ends.push(id, j); this.deg[id]++; this.deg[j]++; } return id; }
  share(top) { const d = [...this.deg].sort((a, b) => b - a); return d.slice(0, top).reduce((s, v) => s + v, 0) / (2 * this.links.length); }
  island(gone = new Set()) { const n = this.deg.length, p = Array.from({ length: n }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }; for (const [a, b] of this.links) if (!gone.has(a) && !gone.has(b)) p[f(a)] = f(b); const c = {}; let m = 0, id = -1; for (let i = 0; i < n; i++) if (!gone.has(i)) { const k = f(i); c[k] = (c[k] || 0) + 1; if (c[k] > m) { m = c[k]; id = k; } } return { size: m, in: i => !gone.has(i) && f(i) === id }; }
};
EM.checks.push(
  ['Opening a shortcut: minutes for the trip once drivers settle', () => { const m = new EM.Roads(4000); m.open = true; for (let i = 0; i < 3000; i++) m.day(); return [m.mean(), 80, 1e-3]; }],
  ['The highest of ten guesses is too high by (in typical misses)', () => { const r = EM.rng(5); let s = 0; for (let i = 0; i < 60000; i++) { let m = -9; for (let k = 0; k < 10; k++) m = Math.max(m, EM.gauss(r)); s += m; } return [s / 60000, 1.53875, 0.01]; }],
  ['Pairs who would both rather swap, after 200 matchings', () => { const r = EM.rng(3); let s = 0; for (let i = 0; i < 200; i++) { const m = new EM.Match(20, r); while (m.step()); s += m.unhappy().length; } return [s, 0, 1e-9]; }],
  ['Lending out 90 of every 100: money per dollar put in', () => [EM.lend(1, 0.1, 0, 400).reduce((s, v) => s + v, 0), 10, 1e-6]],
);
EM.runCheck = i => { const [name, fn] = EM.checks[i], t = Date.now(), [got, want, tol, ok] = fn(); return { i, name, got, want, tol, ok: ok ?? Math.abs(got - want) <= tol * Math.max(1, tol > 5e-4 ? Math.abs(want) : 1), ms: Date.now() - t }; };

/* ----------------------------------------------------- Worker messages */
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let city, job = 0; const cache = {};
  const base = p => { const k = p.gamma + '/' + p.risk; if (!cache[k]) { const h = new EM.House({ ...p, tax: 0, wtax: 0 }); cache[k] = { h, S: h.steady() }; } return cache[k]; };
  const breathe = () => new Promise(r => setTimeout(r));
  const on = {
    cityNew(d) { city = new EM.Cities(128, d.p, d.seed); on.cityStats(); on.cityStep({ steps: d.warm || 0, dt: d.dt || 4 }); },
    citySet(d) { city.set(d.p); on.cityStats(); },
    cityStats() { postMessage({ type: 'disp', g: city.dispersion() }); },
    cityBrush(d) { city.brush(d.x, d.y, d.mode); },
    cityStep(d) {
      for (let i = 0; i < d.steps; i++) city.step(d.dt);
      const L = Float32Array.from(city.L); postMessage({ type: 'city', L, t: city.t, ...city.census() }, [L.buffer]);
    },
    house({ p }) {
      const t0 = performance.now(), b = base(p), h = new EM.House(p), S = h.steady(b.S); let W = 0, Wb = 0;
      for (let k = 0; k < S.m.length; k++) { W += S.m[k] * S.V[k]; Wb += b.S.m[k] * b.S.V[k]; }
      const strip = (h, S) => ({ K: S.K, r: S.r, w: S.w, Y: S.Y, T: S.T, m: S.m, spend: h.spendGini(S.m, S.c), ...h.inequality(S.m) });
      postMessage({ type: 'house', now: strip(h, S), base: strip(b.h, b.S), a: h.a, z: h.z, cev: h.cev(W, Wb), ms: performance.now() - t0 });
    },
    shock({ p, kind, id }) {
      const b = base(p), h = new EM.House(p), S = h.steady(b.S); let m0 = S.m, tfp = () => 1, V0 = S.V;
      if (kind === 'policy') { m0 = b.S.m; V0 = b.S.V; }
      if (kind === 'slump') tfp = t => 1 - 0.1 * Math.exp(-t / 8);
      if (kind === 'war') m0 = h.remap(S.m, a => a * 0.7);
      if (kind === 'level') {
        const g = h.marginal(S.m); let F = 0, i = 0; while (F + g[i] < 0.9) F += g[i++]; const cap = h.a[i];
        let pot = 0; g.forEach((v, k) => pot += v * Math.max(0, h.a[k] - cap)); m0 = h.remap(S.m, a => Math.min(a, cap) + pot);
      }
      const R = h.transition(S, m0, tfp, (it, err, t, K) => { postMessage({ type: 'iter', id, it, err, t, K }); });
      let win = 0, W0 = 0, W1 = 0;
      if (kind === 'policy' || kind === 'slump') for (let k = 0; k < V0.length; k++) { if (R.V0[k] > V0[k]) win += m0[k]; W0 += m0[k] * V0[k]; W1 += m0[k] * R.V0[k]; }
      postMessage({ type: 'path', id, kind, lor: R.M.map(m => h.inequality(m).lorenz), t: R.t, K: R.K, C: R.C, Y: R.Y, r: R.r, M: R.M, gini: R.M.map(m => h.inequality(m).gini), it: R.it, err: R.err, win, cev: W0 ? h.cev(W1, W0) : 0, K0: b.S.K });
    },
    async phase({ fire, nz, nc, zmax, cmax }) {
      const me = ++job, sum = new Float32Array(nz * nc), runs = 24;
      for (let r = 0; r < runs; r++) {
        for (let y = 0; y < nc; y++) for (let x = 0; x < nz; x++) {
          const net = EM.network(60, zmax * (x + 0.5) / nz, cmax * (y + 0.5) / nc, 1000 * r + 17 * x + y), hit = (r * 7) % 60;
          sum[y * nz + x] += (EM.clear(net, new Set([hit]), fire, -1, false).count - 1) / 59;
        }
        if (r % 3 === 2) { postMessage({ type: 'phase', v: sum.map(s => s / (r + 1)), done: r + 1, runs }); await breathe(); if (me !== job) return; }
      }
    },
    async basin({ r, nw, nd, l0, wr, dr }) {
      const me = ++job, k = new EM.Keen({ r }), v = new Float32Array(nw * nd).fill(-1);
      for (let y = 0; y < nd; y++) {
        for (let x = 0; x < nw; x++) v[y * nw + x] = k.fate(wr[0] + (wr[1] - wr[0]) * (x + 0.5) / nw, l0, dr[0] + (dr[1] - dr[0]) * (y + 0.5) / nd);
        if (y % 6 === 5 || y === nd - 1) { postMessage({ type: 'basin', v: v.slice(), done: (y + 1) / nd }); await breathe(); if (me !== job) return; }
      }
    },
    lyap({ g, C, n, lo, hi }) {
      const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = new EM.BH({ g, C, beta: lo + (hi - lo) * i / (n - 1) }).lyapunov(2500, 1500);
      postMessage({ type: 'lyap', v });
    },
    async checks() { for (let i = 0; i < EM.checks.length; i++) { postMessage({ type: 'check', ...EM.runCheck(i) }); await breathe(); } },
  };
  onmessage = e => on[e.data.type](e.data);
}
if (typeof module !== 'undefined') module.exports = EM;
