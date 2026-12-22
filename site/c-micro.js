/* Microeconomics: markets, consumers, firms */
/* ---------------------------------------------------------------- demand and supply */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, root, area } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE, k1 = v => v === 1 ? '' : v;
  /* demand P = a - bQ, supply P = c + dQ, pol 0 free, 1 ceiling, 2 floor at price k */
  const eq = p => {
    const q0 = Math.max(0, (p.a - p.c) / (p.b + p.d)), p0 = p.a - p.b * q0, on = p.pol === 1 ? p.k < p0 - 1e-9 : p.pol === 2 && p.k > p0 + 1e-9, pr = on ? p.k : p0;
    const qd = Math.max(0, (p.a - pr) / p.b), qs = Math.max(0, (pr - p.c) / p.d), q = on ? Math.min(qd, qs) : q0;
    return { q0, p0, on, pr, qd, qs, q, cs: (p.a - pr) * q - p.b * q * q / 2, ps: (pr - p.c) * q - p.d * q * q / 2, dwl: (q0 - q) ** 2 * (p.b + p.d) / 2 };
  };
  const cl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
  const S0 = { a: 100, b: 1, c: 10, d: 1, pol: 0, k: 40 };
  return {
    id: 'mi-market', track: 'micro', name: 'Demand, supply and surplus', blurb: 'Equilibrium, shifts and price controls',
    title: 'What does a market price do?', lead: 'It picks out every trade where the buyer values the thing more than it costs to make. Drag the curves to shift them, or drag the price away from where it wants to be.', see: ['prices'],
    sim: {
      start: S0,
      controls: [
        { key: 'a', name: 'Demand', h: 'What the keenest buyer would pay', min: 60, max: 120, step: 1, f: v => usd(v) },
        { key: 'c', name: 'Supply', h: 'What the first unit costs to make', min: 0, max: 50, step: 1, f: v => usd(v) },
        { key: 'pol', name: 'Rule on the price', opts: ['None', 'Ceiling', 'Floor'] },
        { key: 'k', name: 'Highest or lowest legal price', min: 0, max: 110, step: 1, f: v => usd(v) },
      ],
      graphs: [{
        x: [0, 100], y: [0, 120], xl: 'quantity', yl: 'price ($)', fy: v => usd(v),
        alt: 'Demand and supply curves with consumer surplus, producer surplus and any deadweight loss shaded',
        draw(G, p) {
          const e = eq(p), D = q => p.a - p.b * q, U = q => p.c + p.d * q, big = v => v > 160;
          if (p.a !== S0.a) G.curve(q => S0.a - p.b * q, { c: 'blue', dash: 1, w: 1.6, a: 0.5 });
          if (p.c !== S0.c) G.curve(q => S0.c + p.d * q, { c: 'green', dash: 1, w: 1.6, a: 0.5 });
          G.area([[0, p.a], [e.q, D(e.q)], [e.q, e.pr], [0, e.pr]], { c: 'blue', a: 0.24 });
          G.area([[0, p.c], [e.q, U(e.q)], [e.q, e.pr], [0, e.pr]], { c: 'green', a: 0.26 });
          if (big(e.cs)) G.lab(e.q * 0.33, e.pr + (p.a - e.pr) * 0.33, e.q > 30 ? 'buyers gain' : 'buyers', { dy: 4 });
          if (big(e.ps)) G.lab(e.q * 0.33, e.pr - (e.pr - p.c) * 0.33, e.q > 30 ? 'sellers gain' : 'sellers', { dy: 6 });
          if (e.on) G.area([[e.q, D(e.q)], [e.q0, e.p0], [e.q, U(e.q)]], { c: 'red', a: 0.4 });
          G.curve(D, { c: 'blue', label: 'Demand', at: 0.88 }).curve(U, { c: 'green', label: 'Supply', at: 0.9 });
          if (p.pol) G.hline(p.k, { c: 'gold' }).lab(93, p.k, p.pol === 1 ? 'ceiling' : 'floor', { c: 'gold', dy: -8, anchor: 'end' }); else G.hline(e.p0);
          if (e.on) { const lo = Math.min(e.qd, e.qs), hi = Math.max(e.qd, e.qs); G.seg([lo, p.k], [hi, p.k], { c: 'red', w: 5 }); if (hi - lo > 8) G.lab((lo + hi) / 2, p.k, (p.pol === 1 ? 'short by ' : 'unsold ') + fmt(hi - lo, 0), { c: 'red', dy: p.pol === 1 ? 21 : -11 }); }
          G.guide(e.q, e.pr).dot(e.q0, e.p0, { hollow: e.on });
        },
        drag: [
          { name: 'Demand curve', c: 'blue', at: p => [15, p.a - 15 * p.b], move: (p, x, y) => ({ a: cl(y + 15 * p.b, 60, 120) }) },
          { name: 'Supply curve', c: 'green', at: p => [62, p.c + 62 * p.d], move: (p, x, y) => ({ c: cl(y - 62 * p.d, 0, 50) }) },
          { name: 'Price', c: 'gold', at: p => [97, p.pol ? p.k : eq(p).p0], move: (p, x, y) => ({ k: cl(y, 0, 110), pol: p.pol || (y < eq(p).p0 ? 1 : 2) }) },
        ],
      }],
      say: p => {
        const e = eq(p), w = ['', 'ceiling', 'floor'][p.pol];
        if (!p.pol) return `At ${usd(e.p0)} buyers want exactly the ${fmt(e.q0, 1)} units sellers offer, so nobody has a reason to change the price.`;
        if (!e.on) return `The market price is ${usd(e.p0)}, which this ${w} already allows. The rule changes nothing.`;
        if (e.q === 0) return `At this price ${p.pol === 1 ? 'no seller can cover the cost of even one unit' : 'nobody wants to buy'}, so the market closes.`;
        return p.pol === 1 ? `Buyers want ${fmt(e.qd, 0)} units but sellers offer ${fmt(e.qs, 0)}. Some buyers go without, and ${usd(e.dwl, 0)} of possible gains vanish.` : `Sellers offer ${fmt(e.qs, 0)} units but buyers take ${fmt(e.qd, 0)}. The rest goes unsold, and ${usd(e.dwl, 0)} of possible gains vanish.`;
      },
      out: p => { const e = eq(p); return [['Price', usd(e.pr)], ['Units traded', fmt(e.q, 1)], ['Consumer surplus', usd(e.cs, 0)], ['Producer surplus', usd(e.ps, 0)]]; },
      goals: [
        { t: 'With no price rule, shift one curve so the price goes up while the quantity goes down', done: p => { const e = eq(p); return !p.pol && e.p0 > 55 && e.q0 < 45 && p.a === 100; } },
        { t: 'Set a ceiling that leaves buyers short by 30 units or more', done: p => { const e = eq(p); return p.pol === 1 && e.on && e.qd - e.qs >= 30; } },
        { t: 'Find a price floor so high that sellers themselves end up worse off', done: p => { const e = eq(p); return p.pol === 2 && e.on && e.ps < eq({ ...p, pol: 0 }).ps; } },
      ],
    },
    argument: [
      { t: 'Read demand as a queue of buyers, keenest first: \\(a-bQ\\) is what the buyer of unit \\(Q\\) would pay at most. Read supply as a queue of units, cheapest first: \\(c+dQ\\) is what unit \\(Q\\) costs to make. In equilibrium, one price suits both.', tex: 'a-bQ=c+dQ\\;\\Rightarrow\\;Q_0=\\frac{a-c}{b+d},\\quad P_0=\\frac{ad+bc}{b+d}', set: {} },
      { t: 'Shift demand up by a dollar, so \\(a\\) rises by one, and differentiate. Price and quantity both rise, but price rises by less than a dollar because sellers respond. A rise in cost \\(c\\) pushes price up and quantity down.', tex: '\\frac{\\partial P_0}{\\partial a}=\\frac{d}{b+d}<1,\\qquad \\frac{\\partial Q_0}{\\partial a}=\\frac{1}{b+d}', set: { a: 118 } },
      { t: 'How strongly quantity reacts is best measured in percentages, so that units don’t matter. That is the price elasticity. On a straight demand curve it changes all the way along, because \\(P/Q\\) does.', tex: '\\varepsilon=\\frac{dQ}{dP}\\cdot\\frac{P}{Q}=-\\frac1b\\cdot\\frac{P}{Q}' },
      { t: 'Each unit traded creates a gain equal to its value minus its cost, whoever pockets it. Add those gains up to \\(Q\\) units.', tex: 'W(Q)=\\int_0^Q\\big[(a-bq)-(c+dq)\\big]\\,dq' },
      { t: 'Total gain is greatest where one more unit adds nothing, meaning its value equals its cost. That is the market quantity. The second derivative, \\(-(b+d)\\), is negative, so this is a maximum.', tex: "W'(Q)=(a-bQ)-(c+dQ)=0\\;\\Rightarrow\\;Q=Q_0" },
      { t: 'A binding ceiling \\(\\bar P\\) cuts what sellers offer. Buyers who still get the good pay less, which is a transfer. The units between \\(Q_s\\) and \\(Q_0\\) are no longer made, which is a loss.', tex: 'Q_s=\\frac{\\bar P-c}{d},\\qquad DWL=\\tfrac12(b+d)(Q_0-Q_s)^2', set: { pol: 1, k: 35 } },
    ],
    example: { q: 'Demand is \\(P=100-Q\\) and supply is \\(P=10+Q\\). The government caps the price at $40. Who gains, who loses, and by how much?', steps: ['Without the cap, \\(100-Q=10+Q\\), so \\(Q_0=45\\) and \\(P_0=55\\). Each side’s surplus is \\(\\tfrac12\\times45\\times45=1012.5\\) dollars.', 'At $40 sellers offer \\(40-10=30\\) units, while buyers want \\(100-40=60\\). The shortage is 30 units.', 'Producer surplus falls to \\(\\tfrac12\\times30\\times30=450\\) dollars.', 'If the 30 units go to the keenest buyers, unit 30 is worth \\(100-30=70\\) dollars. Consumer surplus is \\(\\tfrac12\\times30\\times(100-70)+30\\times(70-40)=450+900=1350\\) dollars.', 'Buyers gain $337.50 and sellers lose $562.50. The difference, $225, is the deadweight loss: \\(\\tfrac12\\times(70-40)\\times(45-30)=225\\).'] },
    practice: [
      { name: 'Find the market price', make(r) { const B = r.int(2, 6), D = r.int(1, 5), P = r.int(6, 24), q = r.int(5, 30) + D * P, A = q + B * P, c = q - D * P; return { q: `Buyers want \\(Q_d=${A}-${B}P\\) units and sellers offer \\(Q_s=${c}+${k1(D)}P\\). What is the equilibrium price?`, a: P, alt: root(x => A - B * x - (c + D * x), 0, 1000), unit: 'dollars', hint: 'At the equilibrium price the two quantities are equal.', steps: [`Set \\(${A}-${B}P=${c}+${k1(D)}P\\).`, `Collect terms: \\(${A - c}=${B + D}P\\).`, `So \\(P=${P}\\) dollars, and \\(${q}\\) units are traded.`] }; } },
      { name: 'What shifted?', make(r) { const g = r.pick(['coffee', 'bicycles', 'strawberries', 'timber', 'used phones']), L = [['risen', 'risen', 'Demand rose', 'Along an unchanged supply curve, price and quantity move together. A rise in demand raises both.'], ['fallen', 'fallen', 'Demand fell', 'Along an unchanged supply curve, price and quantity move together. A fall in demand lowers both.'], ['risen', 'fallen', 'Supply fell', 'Along an unchanged demand curve, price and quantity move in opposite directions. A dearer price with fewer sales means supply moved left.'], ['fallen', 'risen', 'Supply rose', 'Along an unchanged demand curve, price and quantity move in opposite directions. A cheaper price with more sales means supply moved right.']], i = r.int(0, 3); return { q: `The price of ${g} has ${L[i][0]} and the quantity sold has ${L[i][1]}. Only one curve moved. Which story fits?`, opts: L.map(x => x[2]), right: i, steps: [L[i][3]] }; } },
      { name: 'Consumer surplus', make(r) { const b = r.int(1, 4), q = 2 * r.int(4, 15), P = r.int(5, 40), a = P + b * q; return { q: `Demand is \\(P=${a}-${k1(b)}Q\\) and the market price is $${P}. How large is consumer surplus?`, a: b * q * q / 2, alt: area(x => a - b * x - P, 0, q), unit: 'dollars', hint: 'Find how many units are bought, then the triangle between demand and the price.', steps: [`Units bought: \\(${a}-${k1(b)}Q=${P}\\), so \\(Q=${q}\\).`, `The triangle is ${q} wide and \\(${a}-${P}=${b * q}\\) tall.`, `Its area is \\(\\tfrac12\\times${q}\\times${b * q}=${b * q * q / 2}\\) dollars.`] }; } },
      { name: 'Elasticity at a point', make(r) { const B = r.int(2, 8), P = r.int(4, 20), q = r.int(10, 90), A = q + B * P, f = x => A - B * x, h = 1e-4, a = B * P / q; return { q: `Demand is \\(Q=${A}-${B}P\\). What is the price elasticity of demand when the price is $${P}? Give its size as a positive number, to 2 decimals.`, a, alt: -((f(P * (1 + h)) - f(P * (1 - h))) / f(P)) / (2 * h), hint: 'Elasticity is \\(\\frac{dQ}{dP}\\cdot\\frac PQ\\).', steps: [`At a price of $${P}, \\(Q=${A}-${B}\\times${P}=${q}\\).`, `The slope is \\(dQ/dP=-${B}\\).`, `So \\(|\\varepsilon|=${B}\\times\\frac{${P}}{${q}}=${fmt(a)}\\). Demand is ${a > 1 ? 'elastic: a 1% price rise loses more than 1% of sales' : a < 1 ? 'inelastic: a 1% price rise loses less than 1% of sales' : 'unit elastic'} at this point.`] }; } },
      { name: 'Shortage under a ceiling', make(r) { const b = r.int(1, 3), d = r.int(1, 3), m = r.int(1, 5), c = r.int(3, 20), q0 = b * d * r.int(6, 10) + m * b, a = c + (b + d) * q0, qs = q0 - m * b, k = c + d * qs, qd = (a - k) / b; return { q: `Demand is \\(P=${a}-${k1(b)}Q\\) and supply is \\(P=${c}+${k1(d)}Q\\). The price is capped at $${k}. How large is the shortage?`, a: qd - qs, alt: root(Q => a - b * Q - k, 0, 2000) - root(Q => c + d * Q - k, 0, 2000), unit: 'units', hint: 'Find what buyers want and what sellers offer at the capped price.', steps: [`Buyers want \\(Q\\) where \\(${a}-${k1(b)}Q=${k}\\), so \\(Q_d=${fmt(qd)}\\).`, `Sellers offer \\(Q\\) where \\(${c}+${k1(d)}Q=${k}\\), so \\(Q_s=${qs}\\).`, `The shortage is \\(${fmt(qd)}-${qs}=${fmt(qd - qs)}\\) units.`] }; } },
      { name: 'Do buyers gain from a ceiling?', make(r) { const b = r.int(1, 6), d = r.int(1, 4), m = 2 * r.int(2, 8), q0 = m + r.int(3, 20), c = r.int(2, 15), a = c + (b + d) * q0, P0 = c + d * q0, qs = q0 - m, k = P0 - d * m, a1 = d * m * qs, l = b * m * m / 2; return { q: `Demand is \\(P=${a}-${k1(b)}Q\\) and supply is \\(P=${c}+${k1(d)}Q\\). The price is capped at $${k}, and the units on sale go to the buyers who value them most. By how much does consumer surplus change? Use a minus sign for a fall.`, a: a1 - l, alt: area(Q => a - b * Q - k, 0, qs) - area(Q => a - b * Q - P0, 0, q0), unit: 'dollars', tol: 0.5, hint: 'Buyers who still get the good save money. Buyers who miss out lose their surplus.', steps: [`Without the cap, \\(Q_0=${q0}\\) and \\(P_0=${P0}\\) dollars.`, `With it, sellers offer \\(Q_s=(${k}-${c})/${d}=${qs}\\) units.`, `Those ${qs} buyers each save \\(${P0}-${k}=${d * m}\\) dollars, a gain of $${fmt(a1)}.`, `The ${m} units no longer sold had given buyers \\(\\tfrac12\\times${m}\\times${b * m}=${fmt(l)}\\) dollars of surplus.`, `The change is \\(${a1}-${l}=${a1 - l}\\) dollars. ${a1 > l ? 'Buyers gain as a group, though some of them now go without.' : a1 < l ? 'Even buyers lose as a group, because too many of them go without.' : 'The two effects cancel out.'}`] }; } },
    ],
    limits: ['It assumes many small buyers and sellers who all see the same price. When one firm is large enough to set the price, use the monopoly model.', 'The surplus shown under a ceiling is the best case. It supposes the scarce units reach the people who value them most, while real shortages are often settled by queues, luck or connections. The floor also ignores the cost of making goods that go unsold.', 'Labour, housing and credit markets have searching, contracts and local market power, so a price rule there can work differently from this graph.'],
    words: [['Equilibrium', 'A price at which buyers want exactly what sellers offer.'], ['Consumer surplus', 'What buyers would have paid at most, minus what they did pay.'], ['Producer surplus', 'What sellers receive, minus the lowest amount they’d have accepted.'], ['Elasticity', 'The percentage change in one thing when another rises by 1%.'], ['Binding', 'A rule is binding if it changes what people would otherwise do.']],
  };
})());

/* ---------------------------------------------------------------- tax */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, root, area } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE;
  /* demand P = a - bQ, supply P = c + dQ, tax t per unit */
  const eq = p => { const q0 = (p.a - p.c) / (p.b + p.d), q = Math.max(0, (p.a - p.c - p.t) / (p.b + p.d)), pd = p.a - p.b * q, ps = pd - p.t; return { q0, p0: p.a - p.b * q0, q, pd, ps, rev: p.t * q, dwl: (q0 - q) * p.t / 2, share: p.b / (p.b + p.d) }; };
  return {
    id: 'mi-tax', track: 'micro', name: 'Who really pays a tax', blurb: 'Incidence and deadweight loss',
    title: 'Who really pays a tax?', lead: 'A tax drives a wedge between what buyers pay and what sellers keep. Drag the curves and see who ends up carrying it, and what gets lost along the way.', see: ['prices'],
    sim: {
      start: { a: 100, b: 1, c: 10, d: 1, t: 30 },
      controls: [
        { key: 't', name: 'Tax per unit', min: 0, max: 80, step: 1, f: v => usd(v) },
        { key: 'b', name: 'Slope of demand', h: 'Steeper means buyers can’t easily do without', min: 0.2, max: 3, step: 0.1 },
        { key: 'd', name: 'Slope of supply', h: 'Steeper means sellers can’t easily adjust', min: 0.2, max: 3, step: 0.1 },
      ],
      graphs: [{
        x: [0, 100], y: [0, 110], xl: 'quantity', yl: 'price ($)',
        draw(G, p) {
          const e = eq(p), D = q => p.a - p.b * q, U = q => p.c + p.d * q;
          G.area([[0, e.pd], [e.q, e.pd], [e.q, e.ps], [0, e.ps]], { c: 'gold', a: 0.28, label: p.t > 6 ? 'tax revenue' : '' });
          G.area([[e.q, e.pd], [e.q0, e.p0], [e.q, e.ps]], { c: 'red', a: 0.4 });
          G.curve(D, { c: 'blue', label: 'Demand', at: 0.8 }).curve(U, { c: 'green', label: 'Supply', at: 0.9 });
          G.guide(e.q, e.pd, { yl: 'P buyers', xl: 'Q' }).guide(e.q, e.ps, { yl: 'P sellers' });
          G.seg([e.q, e.ps], [e.q, e.pd], { c: 'red', w: 4 }).dot(e.q0, e.p0, { hollow: 1, label: 'no tax' });
        },
        drag: [{ name: 'Tax wedge', c: 'red', at: p => { const e = eq(p); return [e.q, e.pd]; }, move: (p, x) => ({ t: Math.max(0, Math.min(80, Math.round(p.a - p.c - x * (p.b + p.d)))) }) }],
        noTicks: true, left: 78,
      }],
      say: p => { const e = eq(p), s = e.share; return !p.t ? 'No tax. Every trade worth making is made.' : e.q === 0 ? 'The tax is bigger than any gain from trading, so the market closes and raises nothing.' : `Buyers carry ${fmt(100 * s, 0)}% of the tax and sellers ${fmt(100 - 100 * s, 0)}%. ${Math.abs(p.b - p.d) < 0.01 ? 'The curves are equally steep, so they split it.' : s > 0.5 ? 'Buyers are the less flexible side, so they carry more.' : 'Sellers are the less flexible side, so they carry more.'}`; },
      out: p => { const e = eq(p); return [['Buyers pay', usd(e.pd)], ['Sellers keep', usd(e.ps)], ['Revenue', usd(e.rev, 0)], ['Deadweight loss', usd(e.dwl, 0)]]; },
      goals: [
        { t: 'Make buyers carry at least 80% of the tax', done: p => p.t > 0 && eq(p).share >= 0.8 },
        { t: 'Raise more than $1,000 of revenue', done: p => eq(p).rev > 1000 },
        { t: 'Raise the tax so far that revenue falls below $500', done: p => p.t > 45 && eq(p).rev < 500 },
      ],
    },
    argument: [
      { t: 'Start without a tax. The market clears where demand meets supply.', tex: 'a-bQ=c+dQ\\;\\Rightarrow\\;Q_0=\\frac{a-c}{b+d}', set: { t: 0 } },
      { t: 'A tax \\(t\\) separates two prices: what buyers pay is what sellers keep, plus the tax.', tex: 'P_b=P_s+t', set: { t: 30 } },
      { t: 'Put both prices on their own curve and solve for the new quantity.', tex: 'a-bQ=c+dQ+t\\;\\Rightarrow\\;Q_t=\\frac{a-c-t}{b+d}' },
      { t: 'Buyers’ price rises along the demand curve by \\(b\\) for every unit no longer sold. That gives their share.', tex: '\\frac{P_b-P_0}{t}=\\frac{b}{b+d}', set: { b: 3, d: 0.5 } },
      { t: 'Some trades that were worth making no longer happen. The lost gains form a triangle, and it grows with the square of the tax.', tex: 'DWL=\\tfrac12\\,t\\,(Q_0-Q_t)=\\frac{t^2}{2(b+d)}', set: { t: 60 } },
    ],
    example: { q: 'Demand is \\(P=100-Q\\) and supply is \\(P=10+Q\\). The government adds a tax of $30 a unit. Find the new prices, the revenue and the deadweight loss.', steps: ['Without the tax, \\(100-Q=10+Q\\), so \\(Q_0=45\\) and \\(P_0=55\\).', 'With the tax, \\(100-Q=10+Q+30\\), so \\(Q_t=30\\).', 'Buyers pay \\(100-30=70\\) dollars. Sellers keep \\(10+30=40\\) dollars. Each side carries $15 of the $30.', 'Revenue is \\(30\\times 30=900\\) dollars.', 'The deadweight loss is \\(\\tfrac12\\times 30\\times(45-30)=225\\) dollars.'] },
    practice: [
      { name: 'The quantity after a tax', make(r) { const b = r.int(1, 3), d = r.int(1, 3), c = r.int(2, 20), q = r.int(8, 25), t = r.int(5, 20), a = c + t + q * (b + d); return { q: `Demand is \\(P=${a}-${b === 1 ? '' : b}Q\\) and supply is \\(P=${c}+${d === 1 ? '' : d}Q\\). A tax of $${t} per unit is introduced. How many units are sold?`, a: q, alt: root(Q => a - b * Q - (c + d * Q + t), 0, 1000), unit: 'units', hint: 'Buyers’ price equals sellers’ price plus the tax.', steps: [`Set \\(${a}-${b}Q=${c}+${d}Q+${t}\\).`, `Collect terms: \\(${a - c - t}=${b + d}Q\\).`, `So \\(Q=${q}\\).`] }; } },
      { name: 'Deadweight loss', make(r) { const b = r.int(1, 3), d = r.int(1, 3), c = r.int(2, 20), q0 = r.int(20, 40), k = r.int(3, 10), t = k * (b + d), a = c + q0 * (b + d); return { q: `Demand is \\(P=${a}-${b === 1 ? '' : b}Q\\) and supply is \\(P=${c}+${d === 1 ? '' : d}Q\\). How large is the deadweight loss of a tax of $${t} per unit?`, a: t * k / 2, alt: area(Q => a - b * Q - (c + d * Q), q0 - k, q0), unit: 'dollars', hint: 'It is the triangle between the two curves, over the units no longer traded.', steps: [`Without the tax, \\(Q_0=${q0}\\).`, `With it, \\(Q_t=${q0 - k}\\), so ${k} trades are lost.`, `\\(DWL=\\tfrac12\\times ${t}\\times ${k}=${fmt(t * k / 2)}\\).`] }; } },
      { name: 'Reading elasticities', make(r) { const L = [['insulin', 'a drug patients can’t skip', 0], ['one brand of bottled water', 'a product with many close substitutes', 1]], [g, w, i] = r.pick(L); return { q: `A tax is placed on ${g}. Supply has an ordinary slope. Who carries most of it?`, opts: ['Buyers', 'Sellers', 'Whoever the law says must send in the money'], right: i, steps: [`This is ${w}, so demand is ${i ? 'very elastic. Buyers leave if the price rises, so sellers absorb the tax.' : 'very inelastic. Buyers keep buying at the higher price, so they carry the tax.'}`, 'Who posts the payment makes no difference. The less flexible side carries more.'] }; } },
    ],
    limits: ['This looks at one market at a time. A tax large enough to matter also moves wages, incomes and other prices.', 'Deadweight loss is only a loss if the market was working well before. A tax on pollution can remove a loss instead.', 'It counts a dollar the same whoever holds it. Whether that’s right is a question of values, which the graph can’t answer.'],
    words: [['Tax incidence', 'Who ends up worse off because of a tax, whoever hands over the money.'], ['Deadweight loss', 'Gains from trade that vanish and go to nobody.'], ['Tax wedge', 'The gap between what buyers pay and what sellers keep.']],
  };
})());

/* ---------------------------------------------------------------- consumer choice */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, pct, root, argmax } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE, k1 = v => v === 1 ? '' : v;
  /* U = x^s y^(1-s); x coffees at p1, cakes at p2, income m; the reader picks x on the budget line */
  const at = p => { const hi = p.m / p.p1, x = Math.max(0.05, Math.min(hi - 0.02, p.x)), y = (p.m - p.p1 * x) / p.p2, bx = p.s * p.m / p.p1, by = (1 - p.s) * p.m / p.p2, U = (a, b) => a ** p.s * b ** (1 - p.s); return { hi, x, y, bx, by, U, u: U(x, y), ub: U(bx, by), mrs: p.s / (1 - p.s) * y / x, pr: p.p1 / p.p2 }; };
  const near = p => { const e = at(p); return Math.abs(e.x - e.bx) < 0.06; };
  const xr = (v, p) => Math.max(0.5, Math.min(Math.floor(10 * p.m / p.p1 - 1) / 10, Math.round(v * 10) / 10));
  return {
    id: 'mi-choice', track: 'micro', name: 'The best bundle you can afford', blurb: 'Budget lines, indifference curves, tangency',
    title: 'How do you spend a budget well?', lead: 'Slide along the budget line. As long as your own rate of exchange differs from the shop’s, there’s a better bundle you can afford.', see: ['prices', 'trade'],
    sim: {
      start: { m: 120, p1: 4, p2: 3, s: 0.5, x: 6 },
      fix: p => ({ ...p, x: xr(p.x, p) }),
      controls: [
        { key: 'm', name: 'Income to spend', min: 60, max: 150, step: 5, f: v => usd(v) },
        { key: 'p1', name: 'Price of a coffee', min: 3, max: 10, step: 0.5, f: v => usd(v) },
        { key: 'p2', name: 'Price of a cake', min: 3, max: 10, step: 0.5, f: v => usd(v) },
        { key: 's', name: 'Taste for coffee', h: 'The exponent \\(\\alpha\\) in \\(U=x^{\\alpha}y^{1-\\alpha}\\)', min: 0.1, max: 0.9, step: 0.05 },
      ],
      graphs: [{
        x: [0, 50], y: [0, 50], xl: 'coffees (x)', yl: 'cakes (y)', alt: 'A budget line with indifference curves; the best bundle is where one of them touches the line',
        draw(G, p) {
          const e = at(p), ic = u => x => (u / x ** p.s) ** (1 / (1 - p.s)), line = x => (p.m - p.p1 * x) / p.p2, f = x => line(x) - ic(e.u)(x);
          for (const t of [8, 16, 24, 32]) G.curve(ic(t), { c: 'soft', w: 1.4, from: 0.3, a: 0.45 });
          G.area([[0, 0], [0, p.m / p.p2], [e.hi, 0]], { c: 'blue', a: 0.09 });
          if (!near(p)) { const [a, b] = e.x < e.bx ? [e.x, root(f, e.bx, e.hi)] : [root(f, 1e-6, e.bx), e.x]; G.between(line, ic(e.u), a, b, { c: 'green', a: 0.4 }); if (Math.abs(b - a) > 13) G.lab(p.s * a + (1 - p.s) * b, line(p.s * a + (1 - p.s) * b), 'better and affordable', { c: 'green', dx: 14, dy: -14, anchor: 'start' }); }
          G.curve([[0, p.m / p.p2], [e.hi, 0]], { c: 'blue', label: 'Budget', at: 1 });
          G.curve(ic(e.u), { c: 'violet', from: 0.3, label: 'Equally good', at: 0.93 });
          const k = 7 / Math.hypot(1, e.mrs); G.seg([e.x - k, e.y + k * e.mrs], [e.x + k, e.y - k * e.mrs], { c: 'red', w: 2.5, dash: 1 }).guide(e.x, e.y).dot(e.x, e.y, { c: 'violet' });
        },
        drag: [{ name: 'Your bundle', c: 'violet', at: p => { const e = at(p); return [e.x, e.y]; }, move: (p, x, y) => { const e = at(p); return { x: xr(Math.abs(x - e.x) < 1e-6 ? (p.m - p.p2 * y) / p.p1 : Math.abs(x - e.bx) < 0.45 ? e.bx : x, p) }; } }],
      }],
      say: p => { const e = at(p); return near(p) ? `This is the best you can do. One more coffee is worth about ${fmt(e.pr)} cakes to you, and that’s what it costs. The curve touches the line and doesn’t cross it.` : e.mrs > e.pr ? `You’d give up ${fmt(e.mrs)} cakes for one more coffee, but the shop asks only ${fmt(e.pr)}. Buy more coffee.` : `One more coffee is worth only ${e.mrs < 0.01 ? 'a crumb of cake' : fmt(e.mrs) + ' cakes'} to you, but it costs ${fmt(e.pr)}. Buy less coffee and more cake.`; },
      out: p => { const e = at(p); return [['Coffees and cakes', `${fmt(e.x, 1)} and ${fmt(e.y, 1)}`], ['Your rate (MRS)', fmt(e.mrs)], ['The shop’s rate', fmt(e.pr), 'cakes per coffee'], ['Spent on coffee', pct(p.p1 * e.x / p.m, 0)]]; },
      goals: [
        { t: 'Slide to the bundle where the curve only touches the budget line', done: near },
        { t: 'Raise the price of coffee to $8 or more, then find the new best bundle', done: p => p.p1 >= 8 && near(p) },
        { t: 'Make it best to buy 30 coffees or more, and buy them', done: p => at(p).bx >= 29.9 && near(p) },
      ],
      buttons: [{ name: 'Go to the best bundle', set: p => ({ x: Math.round(at(p).bx * 10) / 10 }) }],
    },
    argument: [
      { t: 'The budget line holds every bundle that uses up income \\(M\\). Its slope is the shop’s rate of exchange: one more coffee costs \\(p_x/p_y\\) cakes, whatever you happen to like.', tex: 'p_xx+p_yy=M\\;\\Rightarrow\\;y=\\frac{M}{p_y}-\\frac{p_x}{p_y}x', set: {} },
      { t: 'An indifference curve joins bundles you like equally. Along it, utility doesn’t change, so the gain from a little more \\(x\\) must cancel the loss from a little less \\(y\\). The slope that does this is the marginal rate of substitution.', tex: 'U_x\\,dx+U_y\\,dy=0\\;\\Rightarrow\\;MRS=-\\frac{dy}{dx}=\\frac{U_x}{U_y}=\\frac{\\alpha}{1-\\alpha}\\cdot\\frac yx' },
      { t: 'If your rate is above the shop’s, trade cake for coffee: you give up less than you were willing to. The green area holds all the bundles that beat yours. It disappears only when the two rates are equal.', tex: 'MRS>\\frac{p_x}{p_y}\\;\\Rightarrow\\;\\text{buy more }x', set: { x: 4 } },
      { t: 'The same result by calculus. Logs keep the ranking of bundles and make the derivatives easy. \\(\\lambda\\) is what one more dollar of income is worth.', tex: '\\mathcal L=\\alpha\\ln x+(1-\\alpha)\\ln y+\\lambda(M-p_xx-p_yy)\\;\\Rightarrow\\;\\frac{\\alpha}{x}=\\lambda p_x,\\;\\;\\frac{1-\\alpha}{y}=\\lambda p_y', set: { x: 15 } },
      { t: 'So spending on \\(x\\) is \\(\\alpha/\\lambda\\) and spending on \\(y\\) is \\((1-\\alpha)/\\lambda\\). They add up to \\(M\\), which gives \\(\\lambda=1/M\\) and the demand functions.', tex: 'x^*=\\frac{\\alpha M}{p_x},\\qquad y^*=\\frac{(1-\\alpha)M}{p_y}', set: { s: 0.75, x: 22.5 } },
      { t: 'With these Cobb-Douglas tastes you always spend the share \\(\\alpha\\) on coffee. If its price doubles, you buy half as much, and the price of cake has no effect on it.', tex: '\\varepsilon_{x,p_x}=-1,\\qquad \\varepsilon_{x,M}=1,\\qquad \\varepsilon_{x,p_y}=0', set: { p1: 8, x: 7.5 } },
    ],
    example: { q: 'Mia has $120. A coffee costs $4 and a cake costs $3. Her utility is \\(U=x^{1/2}y^{1/2}\\). What does she buy, and what would she buy if coffee rose to $6?', steps: ['Her rate of exchange is \\(MRS=\\dfrac{U_x}{U_y}=\\dfrac yx\\).', 'Set it equal to the price ratio: \\(\\dfrac yx=\\dfrac43\\), so \\(3y=4x\\). She spends the same on each good.', 'Put that in the budget: \\(4x+4x=120\\), so \\(x=15\\) and \\(y=20\\).', 'Check against another affordable bundle, 18 coffees and 16 cakes: \\(\\sqrt{18\\times16}\\approx16.97\\), below \\(\\sqrt{15\\times20}\\approx17.32\\).', 'At $6 she still spends $60 on coffee, so \\(x=10\\). Cake stays at \\(y=20\\).'] },
    practice: [
      { name: 'Your rate of exchange', make(r) { const a = r.int(1, 4), b = r.int(1, 4), x = r.int(2, 12), y = r.int(2, 20), m = a * y / (b * x), h = 1e-4, y2 = (x ** a * y ** b / (x + h) ** a) ** (1 / b), y3 = (x ** a * y ** b / (x - h) ** a) ** (1 / b); return { q: `Utility is \\(U=x^{${a}}y^{${b}}\\). At the bundle \\(x=${x}\\), \\(y=${y}\\), how many units of \\(y\\) would you give up for one more unit of \\(x\\)? Give the marginal rate of substitution to 2 decimals.`, a: m, alt: (y3 - y2) / (2 * h), hint: 'Divide the marginal utility of \\(x\\) by the marginal utility of \\(y\\).', steps: [`\\(U_x=${k1(a)}x^{${a - 1}}y^{${b}}\\) and \\(U_y=${k1(b)}x^{${a}}y^{${b - 1}}\\).`, `The ratio simplifies to \\(MRS=\\dfrac{${a}y}{${b}x}\\).`, `At this bundle it is \\(\\dfrac{${a}\\times${y}}{${b}\\times${x}}=${fmt(m)}\\).`] }; } },
      { name: 'Which way to move?', make(r) { const px = r.int(2, 9), py = r.pick([2, 4, 5]), k = r.int(0, 2), pr = px / py, m = +(k === 2 ? pr : pr * (k ? r.pick([0.4, 0.5, 0.6]) : r.pick([1.5, 1.8, 2.2]))).toFixed(2); return { q: `Good \\(x\\) costs $${px} and good \\(y\\) costs $${py}. You spend all your income, and at your current bundle you’d swap at most ${fmt(m)} units of \\(y\\) for one more \\(x\\). What should you do?`, opts: ['Buy more \\(x\\) and less \\(y\\)', 'Buy less \\(x\\) and more \\(y\\)', 'Stay where you are'], right: k, keepOrder: true, steps: [`In the shop, one more \\(x\\) costs \\(${px}/${py}=${fmt(pr)}\\) units of \\(y\\).`, `Your own rate is ${fmt(m)}. ${['That is higher, so \\(x\\) is worth more to you than it costs.', 'That is lower, so \\(x\\) costs more than it is worth to you.', 'The two rates agree, so no swap can help.'][k]}`] }; } },
      { name: 'Cobb-Douglas demand', make(r) { const a = r.int(1, 4), b = r.int(1, 4), p = r.int(2, 9), w = r.int(2, 9), k = r.int(2, 8), M = p * k * (a + b), x = a * k; return { q: `Utility is \\(U=x^{${a}}y^{${b}}\\), income is $${M}, \\(x\\) costs $${p} and \\(y\\) costs $${w}. How many units of \\(x\\) are bought?`, a: x, alt: argmax(t => t <= 0 || t >= M / p ? -1e9 : a * Math.log(t) + b * Math.log((M - p * t) / w), 0, M / p), unit: 'units', hint: 'The exponents set the share of income spent on each good.', steps: [`Tangency: \\(\\dfrac{${a}y}{${b}x}=\\dfrac{${p}}{${w}}\\), so \\(${w}y=\\dfrac{${b}}{${a}}\\times${p}x\\).`, `In the budget: \\(${p}x\\left(1+\\dfrac{${b}}{${a}}\\right)=${M}\\), so spending on \\(x\\) is the share \\(\\dfrac{${a}}{${a + b}}\\) of income.`, `\\(x=\\dfrac{${a}}{${a + b}}\\times\\dfrac{${M}}{${p}}=${x}\\).`] }; } },
      { name: 'Perfect substitutes', make(r) { let a, b, p, w; do { a = r.int(1, 5); b = r.int(1, 5); p = r.int(2, 8); w = r.int(2, 8); } while (a * w === b * p); const n = r.int(3, 9), M = p * w * n, all = a * w > b * p, x = all ? M / p : 0; return { q: `Two brands are perfect substitutes to you: \\(U=${k1(a)}x+${k1(b)}y\\). Income is $${M}, \\(x\\) costs $${p} and \\(y\\) costs $${w}. How many units of \\(x\\) do you buy?`, a: x, alt: argmax(t => a * t + b * (M - p * t) / w, 0, M / p), unit: 'units', hint: 'The marginal rate of substitution never changes here, so check the ends of the budget line.', steps: [`The marginal rate of substitution is always \\(${a}/${b}=${fmt(a / b)}\\), and the price ratio is \\(${p}/${w}=${fmt(p / w)}\\).`, 'They are never equal, so there is no tangency. The best bundle is at a corner.', `A dollar spent on \\(x\\) buys \\(${a}/${p}=${fmt(a / p, 3)}\\) of utility. A dollar spent on \\(y\\) buys \\(${b}/${w}=${fmt(b / w, 3)}\\).`, all ? `So spend everything on \\(x\\): \\(${M}/${p}=${x}\\) units.` : 'So spend everything on \\(y\\) and buy 0 units of \\(x\\).'] }; } },
      { name: 'A good with no income effect', make(r) { const p = r.int(1, 5), w = r.int(2, 5), x = r.int(3, 10), k = p * x, M = p * x * w + w * r.int(5, 20), y = (M - p * w * x) / w; return { q: `Utility is \\(U=${k}\\ln x+y\\). Good \\(x\\) costs $${p * w}, good \\(y\\) costs $${w} and income is $${M}. How many units of \\(y\\) are bought?`, a: y, alt: (M - p * w * argmax(t => t <= 0 ? -1e9 : k * Math.log(t) + (M - p * w * t) / w, 0, M / (p * w))) / w, unit: 'units', hint: 'The marginal utility of \\(y\\) is 1. Find \\(x\\) first.', steps: [`\\(MRS=\\dfrac{${k}/x}{1}=\\dfrac{${k}}{x}\\).`, `Set it equal to the price ratio \\(${p * w}/${w}=${p}\\), so \\(x=${x}\\). Income plays no part in this.`, `Spending on \\(x\\) is \\(${p * w}\\times${x}=${p * w * x}\\) dollars, which leaves $${M - p * w * x}.`, `\\(y=${M - p * w * x}/${w}=${y}\\). Any extra income would go entirely to \\(y\\).`] }; } },
    ],
    limits: ['It takes tastes as known, steady and independent of what other people buy. Habits, advertising and self-control problems are all left out.', 'Tangency works when indifference curves bend smoothly toward the origin and you buy some of both goods. With near-perfect substitutes or indivisible goods, check the corners.', 'Utility numbers only rank bundles. Twice the number doesn’t mean twice the happiness, and numbers can’t be compared between people.'],
    words: [['Budget line', 'All the bundles that cost exactly your income.'], ['Indifference curve', 'Bundles that a person likes equally well.'], ['Marginal rate of substitution', 'How much of one good you’d give up for one more unit of another.'], ['Tangency condition', 'At the best bundle your own rate of exchange equals the price ratio.'], ['Corner solution', 'A best choice that spends nothing on one of the goods.']],
  };
})());

/* ---------------------------------------------------------------- substitution and income effects */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, root, argmax } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE, k1 = v => v === 1 ? '' : v, sg = (v, d = 1) => (v > 0 && +v.toFixed(d) ? '+' : '') + fmt(v, d);
  /* x loaves at price p, y dollars left for everything else, income 60, old price 3.
     Tastes: MRS = (K + s y)/(x - G), i.e. U = ln(x - G) + ln(K + s y)/s, convex for s > -1. s > 0 normal, s < 0 inferior, K + sM < 0 Giffen. */
  const M = 60, P0 = 3, T = [{ s: 1, K: 0, G: 0 }, { s: -1 / 3, K: 26, G: 4 }, { s: -1 / 3, K: 12, G: 13.5 }];
  const dem = (t, p, m) => { const x = Math.min(m / p, (t.K + t.s * m + p * t.G) / (p * (1 + t.s))); return [x, m - p * x]; };
  const hick = (t, p) => { const z = (dem(t, P0, M)[0] - t.G) * (p / P0) ** (-1 / (1 + t.s)); return [z + t.G, (p * z - t.K) / t.s]; };
  const comp = (p, q) => { const t = T[p.t]; return p.w ? dem(t, q, M + (q - P0) * dem(t, P0, M)[0]) : hick(t, q); };
  const ic = (t, [x, y]) => { const c = (x - t.G) * (t.K + t.s * y) ** (1 / t.s); return v => { const z = v - t.G, r = z > 0 ? ((c / z) ** t.s - t.K) / t.s : NaN; return r >= 0 ? r : NaN; }; };
  const E = p => { const t = T[p.t], A = dem(t, P0, M), C = dem(t, p.p, M), B = comp(p, p.p); return { t, A, B, C, sub: B[0] - A[0], inc: C[0] - B[0], tot: C[0] - A[0], m: p.p * B[0] + B[1] }; };
  const cp = v => Math.max(2, Math.min(4.5, Math.round(v * 20) / 20));
  return {
    id: 'mi-slutsky', track: 'micro', name: 'Two effects of a price change', blurb: 'Substitution, income and Giffen goods',
    title: 'Why do we buy less when prices rise?', lead: 'For two separate reasons: other things look like a better deal, and you’re poorer. Hold one still and you can see the other, and find the strange case where a higher price sells more.', see: ['prices', 'inflation'],
    sim: {
      start: { t: 0, p: 2, w: 0 },
      controls: [
        { key: 't', name: 'Bread is', opts: ['Normal', 'Inferior', 'Giffen'] },
        { key: 'p', name: 'New price of a loaf', h: 'It was $3', min: 2, max: 4.5, step: 0.05, f: v => usd(v) },
        { key: 'w', name: 'Compensate for the price change with', opts: ['Same utility (Hicks)', 'Same bundle (Slutsky)'] },
      ],
      graphs: [
        { title: 'Choices', x: [0, 30], y: [-20, 90], xl: 'loaves of bread', yl: '$ for everything else', fy: v => v < 0 ? '' : fmt(v), alt: 'Old, compensated and new budget lines with the bundle chosen on each',
          draw(G, p) {
            const e = E(p), ln = (m, q) => [[0, m], [m / q, 0]], mv = Math.abs(p.p - P0) > 0.02;
            G.curve(ic(e.t, e.A), { c: 'soft', w: 2, from: e.t.G + 0.01 }).curve(ic(e.t, e.C), { c: 'soft', w: 2, from: e.t.G + 0.01 }); if (p.w && mv) G.curve(ic(e.t, e.B), { c: 'soft', w: 1.5, dash: 1, from: e.t.G + 0.01 });
            G.curve(ln(M, P0), { c: 'blue' }).curve(ln(M, p.p), { c: 'violet' }); if (mv) G.curve(ln(e.m, p.p), { c: 'green', dash: 1 });
            for (const [q, c] of [[e.A, 'blue'], [e.B, 'green'], [e.C, 'violet']]) G.seg([q[0], q[1]], [q[0], -17], { c, w: 1.2, dash: 1 });
            if (mv) { G.seg([e.A[0], -6], [e.B[0], -6], { c: 'green', w: 4, arrow: 1 }).seg([e.B[0], -14], [e.C[0], -14], { c: 'gold', w: 4, arrow: 1 }); const R = Math.max(e.A[0], e.B[0], e.C[0]); G.lab(R, -6, 'substitution', { c: 'green', dx: 10, dy: 5, anchor: 'start' }).lab(R, -14, 'income', { c: 'gold', dx: 10, dy: 5, anchor: 'start' }); }
            const up = p.p > P0, d = [e.A, e.B, e.C], hi = q => d.every(o => o === q || o[1] <= q[1] + 1e-9 || Math.abs(o[0] - q[0]) > 2);
            G.dot(...e.A, { c: 'blue', label: 'old', dx: up ? 12 : -34, dy: up ? 2 : hi(e.A) ? -8 : 20 }); if (mv) G.dot(...e.B, { c: 'green', label: 'compensated', dx: 12, dy: -8 }).dot(...e.C, { c: 'violet', label: 'new', dx: up ? -42 : 12, dy: up ? 12 : -10 });
          },
          drag: [{ name: 'New budget line', c: 'violet', at: p => [M / p.p, 0], move: (p, x) => ({ p: cp(M / Math.max(1, x)) }) }] },
        { title: 'Demand', x: [0, 30], y: [0, 5], xl: 'loaves of bread', yl: 'price ($)', fy: v => usd(v), alt: 'The demand curve for bread and the compensated demand curve',
          draw(G, p) {
            const e = E(p), S = f => Array.from({ length: 61 }, (_, i) => { const q = 1.9 + i * 0.05; return [f(q)[0], q]; });
            G.curve(S(q => comp(p, q)), { c: 'green', dash: 1 }).curve(S(q => dem(e.t, q, M)), { c: 'violet', label: 'Demand', at: 0.27 });
            G.lab(comp(p, 1.9)[0], 1.9, 'Compensated', { c: 'green', dy: 22 }).guide(e.A[0], P0).guide(e.C[0], p.p).dot(e.A[0], P0, { c: 'blue' }).dot(e.B[0], p.p, { c: 'green' });
          },
          drag: [{ name: 'New price', c: 'violet', at: p => [E(p).C[0], p.p], move: (p, x, y) => ({ p: cp(y) }) }] },
      ],
      say: p => {
        const e = E(p), up = p.p > P0; if (Math.abs(p.p - P0) < 0.01) return 'The price hasn’t changed yet. Move it to split the response into two parts.';
        const corner = e.C[1] < 0.01, a = `Bread got ${up ? 'dearer' : 'cheaper'}, so the substitution effect is ${sg(e.sub, 2)} loaves. The buyer is also ${up ? 'poorer' : 'richer'}, which adds ${sg(e.inc, 2)}. `;
        if (corner) return a + 'All income now goes on bread, so there’s nothing left to cut but bread itself.';
        return a + (p.t === 0 ? 'For a normal good, both push the same way.' : p.t === 1 ? 'For an inferior good they pull against each other, and here substitution wins.' : `The income effect wins, so a ${up ? 'higher' : 'lower'} price means ${up ? 'more' : 'less'} bread.`);
      },
      out: p => { const e = E(p); return [['Substitution effect', sg(e.sub, 2), 'loaves'], ['Income effect', sg(e.inc, 2), 'loaves'], ['Total change', sg(e.tot, 2), 'loaves'], ['Compensation', (e.m - M >= 0.005 ? '+' : '') + usd(+(e.m - M).toFixed(2)), 'added to income']]; },
      goals: [
        { t: 'Make a normal good dearer until at least 3 fewer loaves are bought', done: p => p.t === 0 && E(p).tot <= -3 },
        { t: 'With an inferior good, find an income effect that cancels 2 loaves or more', done: p => { const e = E(p); return p.t === 1 && e.sub * e.inc < 0 && Math.abs(e.inc) >= 2; } },
        { t: 'Find a case where a lower price means less is bought', done: p => p.p < P0 && E(p).tot < -0.05 },
      ],
    },
    argument: [
      { t: 'Define two kinds of demand. Ordinary demand \\(x(p,M)\\) holds income fixed. Compensated demand \\(h(p,u)\\) holds satisfaction fixed: it’s the \\(x\\) in the cheapest bundle that reaches utility \\(u\\), and that bundle costs \\(e(p,u)\\).', tex: 'e(p,u)=\\min_{x,y}\\{\\,px+y\\;:\\;U(x,y)=u\\,\\}', set: {}, g: 1 },
      { t: 'Give someone exactly the income \\(e(p,u)\\) and the two demands agree. This holds at every price, so it’s an identity.', tex: 'h(p,u)=x\\big(p,\\,e(p,u)\\big)' },
      { t: 'Differentiate both sides by \\(p\\). On the right, the price acts directly and also through the income needed, so the chain rule gives two terms.', tex: '\\frac{\\partial h}{\\partial p}=\\frac{\\partial x}{\\partial p}+\\frac{\\partial x}{\\partial M}\\cdot\\frac{\\partial e}{\\partial p}' },
      { t: 'If bread rises by one cent and you buy \\(x\\) loaves, staying as well off costs \\(x\\) cents more. Rearranging the bundle saves nothing to first order, because it was already the cheapest. This is Shephard’s lemma.', tex: '\\frac{\\partial e}{\\partial p}=h(p,u)=x' },
      { t: 'Put it in and rearrange. This is the Slutsky equation. The first term is never positive, because along an indifference curve a dearer good is always replaced by a cheaper one.', tex: '\\frac{\\partial x}{\\partial p}=\\underbrace{\\frac{\\partial h}{\\partial p}}_{\\text{substitution}\\;\\le\\,0}-\\underbrace{x\\,\\frac{\\partial x}{\\partial M}}_{\\text{income}}', set: { t: 1 }, g: 0 },
      { t: 'For a normal good \\(\\partial x/\\partial M>0\\), so both terms are negative. Demand can slope up only if the good is inferior and takes up so much of the budget that the income term wins. That is a Giffen good.', tex: '\\frac{\\partial x}{\\partial p}>0\\iff -x\\,\\frac{\\partial x}{\\partial M}>\\left|\\frac{\\partial h}{\\partial p}\\right|', set: { t: 2, p: 2.3 }, g: 1 },
    ],
    example: { q: 'Utility is \\(U=xy\\), income is $120, and \\(y\\) costs $1. The price of \\(x\\) rises from $1 to $4. Split the change in \\(x\\) into Hicks substitution and income effects.', steps: ['With these tastes half of income goes on each good. Before: \\(x=60\\), \\(y=60\\) and \\(U=3600\\).', 'After: \\(x=60/4=15\\). The total change is \\(-45\\).', 'Now find the cheapest way to reach the old utility at the new price. Tangency gives \\(y/x=4\\), so \\(y=4x\\).', 'Then \\(x\\times4x=3600\\), so \\(x=30\\) and \\(y=120\\). This bundle costs \\(4\\times30+120=240\\) dollars.', 'Substitution effect: \\(30-60=-30\\). Income effect: \\(15-30=-15\\). They add up to \\(-45\\).', 'The buyer would need an extra $120 to be as well off as before. That is called the compensating variation.'] },
    practice: [
      { name: 'Read the two effects', make(r) { const up = r.pick([0, 1]), A = r.int(20, 40), s = r.int(4, 10) * (up ? -1 : 1), k = r.int(0, 2), inc = (k === 0 ? 1 : -1) * Math.sign(s) * (k === 2 ? Math.abs(s) + r.int(1, 5) : r.int(1, 3)), B = A + s, D = B + inc; return { q: `<p>The price of rice ${up ? 'rises' : 'falls'}. The table shows how much a household buys.</p><table class="gm"><tr><th>Situation</th><th>Rice (kg)</th></tr><tr><td>Old price, old income</td><td>${A}</td></tr><tr><td>New price, income adjusted to keep utility the same</td><td>${B}</td></tr><tr><td>New price, old income</td><td>${D}</td></tr></table><p>What kind of good is rice for this household?</p>`, opts: ['Normal', 'Inferior, but not Giffen', 'Giffen'], right: k, keepOrder: true, steps: [`Substitution effect: \\(${B}-${A}=${s}\\). Income effect: \\(${D}-${B}=${inc}\\).`, `The buyer became ${up ? 'poorer' : 'richer'} and the income effect is ${inc > 0 ? 'positive' : 'negative'}, so rice is ${k ? 'inferior' : 'normal'}.`, k === 2 ? 'The income effect is larger than the substitution effect, so the quantity moves the same way as the price. It is a Giffen good.' : k ? 'Substitution is the larger effect, so the quantity still moves against the price. It isn’t Giffen.' : 'Both effects push the same way, so the quantity moves against the price.'] }; } },
      { name: 'Compensation, the Slutsky way', make(r) { const p0 = r.int(2, 6), d = r.int(1, 4), x = r.int(5, 20), M = 2 * p0 * x, p1 = p0 + d; return { q: `Utility is \\(U=xy\\) and income is $${M}. The price of \\(x\\) rises from $${p0} to $${p1}, while \\(y\\) costs $1. How much extra income would let the buyer afford the old bundle exactly?`, a: d * x, alt: (() => { const o = argmax(t => t * (M - p0 * t), 0, M / p0); return p1 * o + (M - p0 * o) - M; })(), unit: 'dollars', hint: 'First find how much \\(x\\) was bought before the change.', steps: [`Half of income goes on \\(x\\), so the old quantity was \\(${M / 2}/${p0}=${x}\\).`, `Each of those units now costs $${d} more.`, `The buyer needs \\(${d}\\times${x}=${d * x}\\) dollars. This is the Slutsky compensation. It’s slightly more than Hicks compensation, because with it the buyer can rearrange and end up better off.`] }; } },
      { name: 'The Hicks substitution effect', make(r) { const k = r.int(2, 4), p0 = r.int(1, 3), x = k * r.int(3, 15), M = 2 * p0 * x, p1 = p0 * k * k, u = x * p0 * x, B = x / k; return { q: `Utility is \\(U=xy\\), income is $${M} and \\(y\\) costs $1. The price of \\(x\\) rises from $${p0} to $${p1}. What is the Hicks substitution effect on \\(x\\)? Use a minus sign for a fall.`, a: B - x, alt: argmax(t => t <= 0 ? -1e12 : -(p1 * t + u / t), 0, x) - x, unit: 'units', hint: 'Find the cheapest bundle at the new price that keeps utility where it was.', steps: [`Before: \\(x=${x}\\), \\(y=${p0 * x}\\) and \\(U=${u}\\).`, `At the new price, tangency gives \\(y=${p1}x\\).`, `Keep utility: \\(x\\times${p1}x=${u}\\), so \\(x=${B}\\).`, `The substitution effect is \\(${B}-${x}=${B - x}\\).`] }; } },
      { name: 'The Slutsky equation in elasticities', make(r) { const w = r.step(0.05, 0.6, 0.05), n = r.step(-1, 2, 0.25), h = -r.step(0.2, 1.2, 0.1), e = h - w * n, x = 40, m = 40 / w; return { q: `A household spends ${fmt(100 * w, 0)}% of its income on food. Its income elasticity for food is ${fmt(n)} and its compensated price elasticity is ${fmt(h)}. What is its ordinary price elasticity? Keep the sign.`, a: e, alt: root(z => { const f = d => x * (1 + d) ** z * ((m + d * x) / m) ** n; return (f(1e-4) - f(-1e-4)) / (2e-4 * x) - h; }, -5, 5), tol: 0.006, hint: 'Multiply the Slutsky equation by \\(p/x\\).', steps: ['Multiplying \\(\\frac{\\partial x}{\\partial p}=\\frac{\\partial h}{\\partial p}-x\\frac{\\partial x}{\\partial M}\\) by \\(p/x\\) gives \\(\\varepsilon=\\varepsilon^h-w\\,\\eta\\), where \\(w\\) is the budget share and \\(\\eta\\) the income elasticity.', `\\(\\varepsilon=${fmt(h).replace('−', '-')}-${fmt(w)}\\times${n < 0 ? '(' + n + ')' : fmt(n)}=${fmt(e, 4).replace('−', '-')}\\).`, n < 0 ? (e > 0 ? 'The good is inferior and the income effect wins, so it is Giffen.' : 'Food is inferior here, so the income effect weakens the response.') : n ? 'Food is normal here, so the income effect strengthens the response.' : 'With no income effect, ordinary and compensated demand agree.'] }; } },
      { name: 'What a price change costs you', make(r) { const k = r.pick([1.5, 2, 3, 0.5]), p0 = r.pick([4, 8]), x = 2 * r.int(3, 15), M = 2 * p0 * x, p1 = p0 * k * k, u = p0 * x * x; return { q: `Utility is \\(U=x^{1/2}y^{1/2}\\), income is $${M}, and \\(y\\) costs $1. The price of \\(x\\) changes from $${p0} to $${p1}. How much must income change to leave the buyer exactly as well off as before? Use a minus sign if income can fall.`, a: M * (k - 1), alt: -Math.max(...[argmax(t => t <= 0 ? -1e12 : -(p1 * t + u / t), 0, 4 * x)].map(t => -(p1 * t + u / t))) - M, unit: 'dollars', hint: 'Work out the cost of reaching the old utility at the new price.', steps: [`Before: \\(x=${x}\\) and \\(y=${p0 * x}\\), so \\(xy=${u}\\). Utility stays the same if \\(xy\\) does.`, `At the new price tangency gives \\(y=${p1}x\\), so \\(${p1}x^2=${u}\\) and \\(x=${fmt(x / k)}\\).`, `That bundle costs \\(2\\times${p1}\\times${fmt(x / k, 4)}=${fmt(2 * p1 * x / k).replace(/,/g, '')}\\) dollars.`, `The change is \\(${fmt(M * k).replace(/,/g, '')}-${M}=${fmt(M * (k - 1)).replace('−', '-').replace(/,/g, '')}\\) dollars. This is the compensating variation. For these tastes the cost of living moves with the square root of the price.`] }; } },
    ],
    limits: ['The split is a thought experiment. In life you only see the total change, and the two parts have to be estimated.', 'Hicks keeps satisfaction the same, Slutsky keeps the old bundle affordable. For a tiny price change they agree, and for a large one they differ a little, so say which one you use.', 'The Giffen case here uses invented tastes. Convincing real examples are rare: they need a very poor household with a staple food that dominates its budget.'],
    words: [['Substitution effect', 'The change in what you buy because relative prices changed, with real income held still.'], ['Income effect', 'The change in what you buy because the price change made you richer or poorer.'], ['Inferior good', 'Something you buy less of as your income rises.'], ['Giffen good', 'An inferior good whose demand rises with its own price.'], ['Compensating variation', 'The income change that would leave you as well off as before the price moved.']],
  };
})());

/* ---------------------------------------------------------------- costs */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, root, argmax } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE, k1 = v => v === 1 ? '' : v;
  /* hours needed L(q) = q^3/10 - 1.2 q^2 + 6q, so VC = wL */
  const hrs = q => q ** 3 / 10 - 1.2 * q * q + 6 * q, mc = (p, q) => p.w * (0.3 * q * q - 2.4 * q + 6), avc = (p, q) => p.w * (q * q / 10 - 1.2 * q + 6), ac = (p, q) => p.F / q + avc(p, q), tc = (p, q) => p.F + p.w * hrs(q);
  const best = p => p.F < 0.01 ? 6 : root(q => mc(p, q) - ac(p, q), 6, 30), cq = v => Math.max(0.5, Math.min(12, Math.round(v * 10) / 10));
  return {
    id: 'mi-cost', track: 'micro', name: 'What it costs to make things', blurb: 'Marginal, average and fixed cost',
    title: 'What does one more unit cost?', lead: 'A bakery pays rent whatever it does and pays bakers by the hour. Drag its output and watch the slope of total cost turn into the marginal cost curve.', see: ['growth', 'prices'],
    sim: {
      start: { q: 2.5, F: 120, w: 10 },
      controls: [
        { key: 'q', name: 'Output', h: 'Batches a day', min: 0.5, max: 12, step: 0.1 },
        { key: 'F', name: 'Fixed cost', h: 'Rent, due even with no output', min: 0, max: 300, step: 10, f: v => usd(v) },
        { key: 'w', name: 'Wage per hour', min: 5, max: 20, step: 1, f: v => usd(v) },
      ],
      graphs: [
        { title: 'Total cost', x: [0, 12], y: [0, 900], xl: 'batches a day', yl: 'total cost ($)', left: 60, fy: v => usd(v), alt: 'Total cost with a ray from the origin and a tangent line at the chosen output',
          draw(G, p) {
            const t = tc(p, p.q), m = mc(p, p.q), h = 2.2; if (p.F > 0) G.hline(p.F, { label: 'fixed cost' });
            G.seg([0, 0], [p.q, t], { c: 'violet', w: 2.5 }).curve(q => tc(p, q), { c: 'ink' }).lab(10, tc(p, 10), 'Total cost', { dx: -10, dy: -4, anchor: 'end' });
            G.seg([p.q - h, t - m * h], [p.q + h, t + m * h], { c: 'red', w: 3 }); if (p.q > 2) G.lab(p.q / 2, t / 2, 'slope = AC', { c: 'violet', ...(p.q > 9.6 ? { dx: -12, dy: -4, anchor: 'end' } : { dx: 14, dy: 16, anchor: 'start' }) }); if (p.q > 8.5) G.lab(p.q - h, t - m * h, 'slope = MC', { c: 'red', dx: 8, dy: 16, anchor: 'start' }); else G.lab(Math.min(9, p.q + h), t + m * Math.min(9 - p.q, h), 'slope = MC', { c: 'red', dx: 8, dy: 18, anchor: 'start' });
          },
          drag: [{ name: 'Output', c: 'ink', at: p => [p.q, tc(p, p.q)], move: (p, x) => ({ q: cq(x) }) }] },
        { title: 'Cost per batch', x: [0, 12], y: [0, 140], xl: 'batches a day', yl: '$ per batch', left: 60, fy: v => usd(v), alt: 'Marginal, average and average variable cost curves',
          draw(G, p) {
            const b = best(p); G.lab(10.6, avc(p, 10.6), p.F > 0 ? 'AVC' : 'AC = AVC', { c: 'gold', dx: p.F > 0 ? 4 : -30, dy: 20, anchor: 'start' }).curve(q => avc(p, q), { c: 'gold', from: 0.05 }).curve(q => q > 0 ? ac(p, q) : NaN, { c: 'violet', from: 0.05, label: p.F > 0 ? 'AC' : '', at: 0.86 }).curve(q => mc(p, q), { c: 'red', label: 'MC', at: 0.96 });
            G.guide(p.q, ac(p, p.q)).dot(p.q, mc(p, p.q), { c: 'red' }).dot(p.q, avc(p, p.q), { c: 'gold', r: 5 }); if (b <= 12) G.dot(b, ac(p, b), { hollow: 1, c: 'violet', label: 'lowest AC', dx: -30, dy: -14 });
          },
          drag: [{ name: 'Output', c: 'violet', at: p => [p.q, ac(p, p.q)], move: (p, x) => ({ q: cq(x) }) }] },
      ],
      say: p => { const m = mc(p, p.q), a = ac(p, p.q), b = best(p), r = p.q < 4; return Math.abs(p.q - b) < 0.07 ? `Marginal and average cost have met, at about ${usd(a, 0)}. The ray and the tangent line up, and average cost is at its lowest.` : m < a ? `Marginal cost here is about ${usd(m, 0)} a batch, less than the average of ${usd(a, 0)}, so making a little more pulls the average down. ${r ? 'Extra bakers still make each other more productive.' : 'Marginal cost is already rising, though.'}` : `Marginal cost here is about ${usd(m, 0)} a batch, more than the average of ${usd(a, 0)}, so making a little more pushes the average up.`; },
      out: p => [['Total cost', usd(tc(p, p.q), 0)], ['Average cost', usd(ac(p, p.q))], ['Average variable cost', usd(avc(p, p.q))], ['Marginal cost', usd(mc(p, p.q))]],
      goals: [
        { t: 'Find an output where marginal cost is rising but average cost is still falling', done: p => p.q > 4.05 && p.q < best(p) - 0.1 },
        { t: 'Produce at the lowest possible average cost', done: p => Math.abs(p.q - best(p)) < 0.07 },
        { t: 'Change rent or wages until the cheapest output is above 9 batches', done: p => best(p) > 9 },
      ],
    },
    argument: [
      { t: 'In the short run the oven is fixed and only hours of work \\(L\\) vary. Output is \\(q=f(L)\\). The marginal product is what one more hour adds. At first bakers help each other, then they crowd the oven and it falls. That is diminishing returns.', tex: "MP_L=\\frac{dq}{dL}=f'(L)", set: {}, g: 0 },
      { t: 'Variable cost is the wage bill. One more unit takes \\(1/MP_L\\) hours, each paid \\(w\\). So marginal cost is marginal product turned upside down: it falls while \\(MP_L\\) rises and rises once returns diminish.', tex: 'MC=\\frac{dTC}{dq}=w\\,\\frac{dL}{dq}=\\frac{w}{MP_L}', set: { q: 4 }, g: 1 },
      { t: 'Average cost is total cost over output. On the left graph it’s the slope of the ray from the origin, while marginal cost is the slope of the curve itself. Differentiate the average with the quotient rule.', tex: '\\frac{d}{dq}\\!\\left(\\frac{TC}{q}\\right)=\\frac{TC\'\\,q-TC}{q^2}=\\frac{MC-AC}{q}', set: { q: 5 }, g: 0 },
      { t: 'So the average falls when marginal cost is below it and rises when marginal cost is above it. It can only be flat where they meet, and that must be its lowest point. A new exam mark moves your average in the same way.', tex: "AC'(q)=0\\iff MC=AC", set: { q: 7.2 }, g: 1 },
      { t: 'The same proof works for average variable cost. Fixed cost doesn’t depend on output, so it lifts \\(AC\\) and leaves \\(MC\\) alone. A higher rent moves the lowest point of \\(AC\\) up along the \\(MC\\) curve, to a larger output.', tex: 'AC=AVC+\\frac Fq,\\qquad \\frac{\\partial MC}{\\partial F}=0', set: { F: 300, q: 8.3 }, g: 1 },
      { t: 'In the long run the firm also picks its capital \\(K\\), at a rental price \\(r\\). An isoquant joins the mixes that give the same output, and an isocost line joins mixes that cost the same. The cheapest mix is where they touch: a dollar must add the same output wherever it’s spent.', tex: '\\frac{MP_L}{MP_K}=\\frac wr\\iff\\frac{MP_L}{w}=\\frac{MP_K}{r}' },
    ],
    example: { q: 'A firm’s total cost is \\(TC=100+4q+q^2\\). Find its marginal cost, the output with the lowest average cost, and that cost.', steps: ['Marginal cost is the derivative: \\(MC=4+2q\\).', 'Average cost is \\(AC=\\dfrac{100}{q}+4+q\\).', 'Set them equal: \\(4+2q=\\dfrac{100}{q}+4+q\\), so \\(q=\\dfrac{100}{q}\\) and \\(q=10\\).', 'There \\(AC=10+4+10=24\\) dollars, and \\(MC=4+20=24\\) dollars, as it should be.', 'Check on either side: \\(AC(9)\\approx24.11\\) and \\(AC(11)\\approx24.09\\). Both are higher.'] },
    practice: [
      { name: 'Marginal cost from total cost', make(r) { const F = 10 * r.int(2, 20), a = r.int(1, 3), b = r.int(2, 9), c = 3 * b * b + r.int(10, 40), q = r.int(2, 12), f = x => F + c * x - b * x * x + a * x ** 3, m = c - 2 * b * q + 3 * a * q * q; return { q: `Total cost is \\(TC=${F}+${c}q-${b}q^2+${k1(a)}q^3\\). What is marginal cost at \\(q=${q}\\)?`, a: m, alt: (f(q + 1e-3) - f(q - 1e-3)) / 2e-3, unit: 'dollars', hint: 'Differentiate total cost. The fixed cost drops out.', steps: [`\\(MC=${c}-${2 * b}q+${3 * a}q^2\\).`, `At \\(q=${q}\\): \\(${c}-${2 * b * q}+${3 * a * q * q}=${m}\\) dollars. The fixed cost of $${F} plays no part.`] }; } },
      { name: 'Reading a cost table', make(r) { const F = 10 * r.int(3, 12), m = [r.int(20, 28), r.int(14, 19), r.int(12, 18), r.int(19, 26), r.int(27, 40)], t = [F]; m.forEach(v => t.push(t[t.length - 1] + v)); const n = r.int(2, 5), av = r.pick([0, 1]), a = av ? (t[n] - F) / n : m[n - 1]; return { q: `<table class="gm"><tr><th>Units</th>${t.map((_, i) => `<td>${i}</td>`).join('')}</tr><tr><th>Total cost ($)</th>${t.map(v => `<td>${v}</td>`).join('')}</tr></table><p>${av ? `What is average variable cost when ${n} units are made? Round to 2 decimals.` : `What is the marginal cost of unit ${n}?`}</p>`, a, alt: av ? m.slice(0, n).reduce((s, v) => s + v / n, 0) : n * (t[n] / n) - (n - 1) * (t[n - 1] / (n - 1)), unit: 'dollars', hint: 'The cost at zero units is the fixed cost.', steps: av ? [`Fixed cost is $${F}, the cost of making nothing.`, `Variable cost at ${n} units is \\(${t[n]}-${F}=${t[n] - F}\\) dollars.`, `Per unit that is \\(${t[n] - F}/${n}=${fmt(a)}\\) dollars.`] : [`Going from ${n - 1} to ${n} units raises total cost from $${t[n - 1]} to $${t[n]}.`, `Marginal cost is \\(${t[n]}-${t[n - 1]}=${a}\\) dollars.`] }; } },
      { name: 'Average up or down?', make(r) { const n = 10 * r.int(5, 30), a = r.int(10, 40), k = r.int(0, 2), m = k === 2 ? a : k ? a - r.int(2, 8) : a + r.int(2, 8), up = r.pick([0, 1]); return { q: `At ${n} units a day, a firm’s average cost is $${a} and its marginal cost is $${m}. Marginal cost is ${up ? 'rising' : k === 2 ? 'rising' : 'falling'} at that point. If output goes up slightly, what happens to average cost?`, opts: ['It rises', 'It falls', 'It barely moves, because it is at a turning point'], right: k, keepOrder: true, steps: [`What matters is whether marginal cost is above or below the average, not whether marginal cost is itself rising or falling.`, `Here $${m} is ${['above', 'below', 'equal to'][k]} $${a}, so ${['each extra unit pulls the average up.', 'each extra unit pulls the average down.', 'average cost is momentarily flat.'][k]}`] }; } },
      { name: 'From hours to marginal cost', make(r) { const k = r.pick([10, 20]), w = r.int(2, 12) * 5, q = 10 * r.int(2, 12), m = 2 * w * q / (k * k), L = q * q / (k * k), f = x => k * Math.sqrt(x), h = L * 1e-5; return { q: `Output is \\(q=${k}\\sqrt L\\), where \\(L\\) is hours of work, and the wage is $${w} an hour. What is marginal cost when output is ${q}? Round to 2 decimals.`, a: m, alt: w / ((f(L + h) - f(L - h)) / (2 * h)), unit: 'dollars', hint: 'Marginal cost is the wage divided by the marginal product of labour.', steps: [`Making ${q} units takes \\(L=(${q}/${k})^2=${fmt(L)}\\) hours.`, `Marginal product is \\(\\dfrac{${k}}{2\\sqrt L}=\\dfrac{${k}}{2\\times${fmt(q / k)}}=${fmt(k / (2 * q / k), 4)}\\) units an hour.`, `So \\(MC=${w}/${fmt(k / (2 * q / k), 4)}\\approx${fmt(m)}\\) dollars.`] }; } },
      { name: 'The cheapest scale', make(r) { const b = r.int(1, 4), q = r.int(4, 15), F = b * q * q, c = r.int(2, 20), a = c + 2 * b * q; return { q: `Total cost is \\(TC=${F}+${c}q+${k1(b)}q^2\\). What is the lowest average cost the firm can reach?`, a, alt: (() => { const x = argmax(t => -(F / t + c + b * t), 0.5, 60); return F / x + c + b * x; })(), unit: 'dollars', hint: 'Find the output where marginal cost equals average cost.', steps: [`\\(MC=${c}+${2 * b}q\\) and \\(AC=\\dfrac{${F}}{q}+${c}+${k1(b)}q\\).`, `Setting them equal gives \\(${k1(b)}q=\\dfrac{${F}}{q}\\), so \\(q^2=${q * q}\\) and \\(q=${q}\\).`, `Average cost there is \\(${b * q}+${c}+${b * q}=${a}\\) dollars.`] }; } },
      { name: 'The cheapest mix of inputs', make(r) { let x, y; do { x = r.int(1, 4); y = r.int(1, 4); } while (x === y); const m = r.int(1, 5), w = m * x * x, v = m * y * y, q = x * y * r.int(2, 8), a = 2 * q * m * x * y; return { q: `Output is \\(q=\\sqrt{KL}\\). Labour costs $${w} an hour and machines cost $${v} an hour. What is the lowest total cost of making ${q} units, when both inputs can vary?`, a, alt: -(L => -(w * L + v * q * q / L))(argmax(L => L <= 0 ? -1e12 : -(w * L + v * q * q / L), 0, 6 * q)), unit: 'dollars', hint: 'The ratio of marginal products is \\(K/L\\). Set it equal to the wage over the rental price.', steps: [`\\(\\dfrac{MP_L}{MP_K}=\\dfrac KL\\). Tangency with an isocost line needs \\(\\dfrac KL=\\dfrac{${w}}{${v}}\\).`, `On the isoquant \\(KL=${q * q}\\). Together, \\(L^2=${q * q}\\times\\dfrac{${v}}{${w}}\\), so \\(L=${q * y / x}\\) and \\(K=${q * x / y}\\).`, `Cost is \\(${w}\\times${q * y / x}+${v}\\times${q * x / y}=${w * q * y / x}+${v * q * x / y}=${a}\\) dollars. The two inputs get equal shares, as the exponents are equal.`] }; } },
    ],
    limits: ['Economists’ costs are opportunity costs. They include what the owner’s time and money could earn elsewhere, which an accountant’s figures often leave out.', 'The U shape isn’t a law. Many firms report marginal cost that is roughly flat over the range they use, and software costs almost nothing to copy.', 'What counts as fixed depends on how long you look. Over a few years nearly every cost can be changed.'],
    words: [['Marginal product', 'The extra output from one more unit of an input, with the others held still.'], ['Marginal cost', 'The extra cost of making one more unit.'], ['Fixed cost', 'A cost that doesn’t change with output, such as rent.'], ['Average variable cost', 'Variable cost per unit made. It leaves out fixed cost.'], ['Isoquant', 'All the mixes of inputs that produce the same output.']],
  };
})());

/* ---------------------------------------------------------------- perfect competition */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, root, argmax } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE, k1 = v => v === 1 ? '' : v;
  /* each firm: TC = 256 + 60q - 12q^2 + q^3, so MC = 3(q-4)^2 + 12, min AVC 24 at 6, min AC 60 at 8. Demand P = A - Q/10. */
  const F = 256, LR = 60, SD = 24, mc = q => 3 * (q - 4) ** 2 + 12, avc = q => q * q - 12 * q + 60, ac = q => F / q + avc(q), sup = P => 4 + Math.sqrt(Math.max(0, P - 12) / 3), prof = (P, q) => P * q - F - avc(q) * q;
  const eq = p => { const need = 10 * (p.A - SD); if (need <= 6 * p.N) return { P: SD, Q: need, low: true, q: 6 }; const P = root(x => 10 * (p.A - x) - p.N * sup(x), SD, p.A); return { P, Q: 10 * (p.A - P), q: sup(P) }; };
  const best = p => { const e = eq(p); return Math.abs(p.q - e.q) < 0.08 || e.low && p.q === 0; }, cl = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
  return {
    id: 'mi-perfect', track: 'micro', name: 'Competitive firms', blurb: 'Supply, shutting down and free entry',
    title: 'What does a small firm in a big market do?', lead: 'It takes the price as given and asks only how much to make. Pick its output on the left, move the whole market on the right, then let firms enter and watch the profit go.', see: ['prices', 'growth'], thumbSet: { q: 8.4 },
    sim: {
      start: { q: 5, A: 112, N: 50 },
      controls: [
        { key: 'q', name: 'Your firm’s output', min: 0, max: 12, step: 0.1 },
        { key: 'A', name: 'Market demand', h: 'What the keenest buyer would pay', min: 68, max: 120, step: 4, f: v => usd(v) },
        { key: 'N', name: 'Number of firms', min: 10, max: 100, step: 1 },
      ],
      graphs: [
        { title: 'Your firm', x: [0, 12], y: [0, 130], xl: 'units a day', yl: '$ per unit', fy: v => usd(v), alt: 'Cost curves of one firm with the market price and its profit or loss shaded',
          draw(G, p) {
            const e = eq(p); if (p.q > 0.05) { const a = ac(p.q), g = e.P >= a; G.area([[0, e.P], [p.q, e.P], [p.q, a], [0, a]], { c: g ? 'green' : 'red', a: 0.28 }); if (Math.abs(e.P - a) > 7 && p.q > 2) G.lab(p.q / 2, (e.P + Math.min(a, 130)) / 2, g ? 'profit' : 'loss', { dy: 5 }); }
            G.hline(e.P, { c: 'blue', label: '' }).lab(0, e.P, 'price', { c: 'blue', dx: 6, dy: e.P > LR ? -7 : 17, anchor: 'start' });
            G.curve(q => avc(q), { c: 'gold', label: 'AVC', at: 0.96 }).curve(q => q > 0 ? ac(q) : NaN, { c: 'violet', from: 0.05, label: 'AC', at: 0.93 }).curve(q => mc(q), { c: 'red', label: 'MC', at: 0.98 });
            G.dot(6, SD, { hollow: 1, c: 'gold', r: 5 }).dot(8, LR, { hollow: 1, c: 'violet', r: 5 });
          },
          drag: [{ name: 'Output', c: 'blue', at: p => [p.q, eq(p).P], move: (p, x) => ({ q: cl(r1(x), 0, 12) }) }] },
        { title: 'The market', x: [0, 800], y: [0, 130], xl: 'units a day, all firms', yl: '$ per unit', fy: v => usd(v), alt: 'Market demand and supply, with the long-run supply line',
          draw(G, p) {
            const e = eq(p), S = [[0, 0], [0, SD], [6 * p.N, SD]]; for (let P = SD; P <= 135; P += 1) S.push([p.N * sup(P), P]);
            G.hline(LR, { c: 'violet', label: 'long-run supply' }).curve(Q => p.A - Q / 10, { c: 'blue', label: 'Demand', at: 0.2 }).curve(S, { c: 'green', label: 'Supply', at: 0.84 }).guide(e.Q, e.P).dot(e.Q, e.P);
          },
          drag: [{ name: 'Market demand', c: 'blue', at: p => [30, p.A - 3], move: (p, x, y) => ({ A: cl(4 * Math.round((y + 3) / 4), 68, 120) }) }, { name: 'Number of firms', c: 'green', at: p => [6 * p.N, SD], move: (p, x) => ({ N: cl(Math.round(x / 6), 10, 100) }) }] },
      ],
      say: p => {
        const e = eq(p), m = prof(e.P, e.q), n = p.q;
        if (e.low) return n === 0 ? `The price is at the shut-down point. Closed for the day, the firm loses its ${usd(F)} of fixed cost, exactly what it would lose by making 6 units.` : best(p) ? `At ${usd(SD)} revenue only just covers variable cost. The firm loses ${usd(F)} whether it opens or not, so some firms stay closed.` : `The price has fallen to the shut-down point. Make 6 units or none. Anything else loses more than the fixed cost of ${usd(F)}.`;
        if (!best(p)) return n > 4 && n < e.q ? `Here cost is rising by ${usd(mc(n), 0)} per extra unit and the price is ${usd(e.P, 0)}, so making a little more would help.` : n > e.q ? `At this output cost is rising by ${usd(mc(n), 0)} per extra unit, more than the ${usd(e.P, 0)} price. Make a little less.` : n === 0 ? `Closed, the firm still loses its ${usd(F)} of fixed cost. At this price it does better by opening.` : 'Marginal cost is still falling here, so each unit is cheaper to make than the one before. Stopping now would be a mistake. Make more.';
        return Math.abs(e.P - LR) < 1 ? 'Price equals the lowest average cost, so profit is about zero and no firm wants to enter or leave. This is the long-run resting point.' : m > 0 ? `This is the best output: price equals marginal cost. The firm earns ${usd(m, 0)}, which will attract new firms.` : `The firm loses ${usd(-m, 0)}, but closing would lose the full ${usd(F)} of fixed cost. It stays open for now, and some firms will leave in time.`;
      },
      out: p => { const e = eq(p); return [['Market price', usd(e.P, 1)], ['Your marginal cost', usd(mc(p.q), 1)], ['Your profit', usd(prof(e.P, p.q), 0)], ['Best possible', usd(prof(e.P, e.q), 0), 'at ' + fmt(e.q, 1) + ' units']]; },
      goals: [
        { t: 'Choose the output that earns the most at today’s price', done: best },
        { t: 'Find a market where your firm loses money but should stay open, and run it well', done: p => { const e = eq(p); return !e.low && e.P > SD + 1 && prof(e.P, e.q) < -20 && best(p); } },
        { t: 'Bring profit to zero through entry or exit, with your firm at its best output', done: p => Math.abs(eq(p).P - LR) < 1 && best(p) },
      ],
      play: { name: 'Let firms enter and leave', every: 0.15, step: p => { const z = 1.25 * (p.A - LR), N = p.N + Math.sign(z - p.N), q = r1(eq({ ...p, N }).q); return N === p.N && q === p.q ? null : { N, q }; } },
    },
    argument: [
      { t: 'The firm is too small to move the market price \\(P\\). It can sell as much as it likes at that price, so each extra unit brings in \\(P\\).', tex: '\\pi(q)=Pq-C(q)', set: {}, g: 0 },
      { t: 'Profit is highest where one more unit adds as much to cost as to revenue. The second condition says marginal cost must be rising there. Where it’s falling, \\(P=MC\\) marks the worst output nearby, not the best.', tex: "\\pi'(q)=P-MC(q)=0,\\qquad \\pi''(q)=-MC'(q)<0", set: { q: 8.4 }, g: 0 },
      { t: 'Should it open at all? If closed, it still pays fixed cost \\(F\\). So it opens when revenue covers variable cost, even if it makes a loss overall. Fixed cost is sunk, so it doesn’t affect the decision.', tex: 'Pq-VC-F\\ge-F\\iff P\\ge AVC', set: { A: 80, N: 60, q: 7 }, g: 0 },
      { t: 'Together: the firm’s short-run supply curve is its marginal cost curve above the lowest point of \\(AVC\\). Add up \\(N\\) such firms sideways to get market supply.', tex: 'Q_S(P)=N\\,q(P),\\quad P=MC(q)\\ge\\min AVC', set: { N: 80, q: 7.5 }, g: 1 },
      { t: 'Profit attracts entry. More firms shift supply right and push the price down, until profit is gone. Losses do the reverse. It stops where price equals the lowest average cost.', tex: '\\pi=q\\,(P-AC)=0\\;\\Rightarrow\\;P=\\min AC', set: { N: 65, q: 8 }, g: 0 },
      { t: 'So if new firms have the same costs, a rise in demand raises the price only for a while. In the long run it brings more firms at the old price, and long-run supply is flat.', tex: 'N^*=\\frac{Q_D(\\min AC)}{q^*}', set: { A: 120, N: 75, q: 8 }, g: 1 },
    ],
    example: { q: 'Each firm’s cost is \\(C=50+2q+2q^2\\), and there are 40 firms. Market demand is \\(Q=500-10P\\). Find the short-run price and each firm’s profit. How many firms remain in the long run?', steps: ['Each firm sets \\(P=MC=2+4q\\), so \\(q=(P-2)/4\\).', 'Forty firms supply \\(Q=10(P-2)=10P-20\\). Set it equal to demand: \\(10P-20=500-10P\\), so \\(P=26\\).', 'Each firm makes \\(q=(26-2)/4=6\\). Profit is \\(26\\times6-(50+12+72)=156-134=22\\) dollars, so firms will enter.', 'Lowest average cost: \\(\\dfrac{50}{q}+2+2q=2+4q\\) gives \\(q=5\\), and \\(AC=22\\) dollars. That is the long-run price.', 'Demand at $22 is \\(500-220=280\\) units, so \\(280/5=56\\) firms remain.'] },
    practice: [
      { name: 'How much to make', make(r) { const b = r.int(1, 4), c = r.int(2, 15), q = r.int(3, 20), F = 10 * r.int(1, 12), P = c + 2 * b * q; return { q: `A price-taking firm has costs \\(C=${F}+${c}q+${k1(b)}q^2\\). The market price is $${P}. How many units should it make?`, a: q, alt: argmax(x => P * x - F - c * x - b * x * x, 0, 60), unit: 'units', hint: 'Set price equal to marginal cost.', steps: [`\\(MC=${c}+${2 * b}q\\).`, `Set \\(${c}+${2 * b}q=${P}\\), so \\(q=${q}\\).`, `Check that it should open: average variable cost is \\(${c}+${b * q}=${c + b * q}\\) dollars, below the price.`] }; } },
      { name: 'Open, or shut down?', make(r) { const q = 10 * r.int(4, 20), v = r.int(8, 20), f = r.int(3, 9), k = r.int(0, 2), P = k === 0 ? v + f + r.int(1, 5) : k === 1 ? v + r.int(1, f - 1) : v - r.int(1, 4); return { q: `A firm’s best output is ${q} units a day. There its variable cost is $${fmt(v * q)} and its fixed cost is $${fmt(f * q)}. The market price is $${P}. What should it do today?`, opts: ['Open, and make a profit', 'Open, and accept a loss', 'Shut down for now'], right: k, keepOrder: true, steps: [`Average variable cost is \\(${v * q}/${q}=${v}\\) dollars. Average cost is \\(${(v + f) * q}/${q}=${v + f}\\) dollars.`, [`The price of $${P} is above both, so it opens and earns \\(${q}\\times(${P}-${v + f})=${q * (P - v - f)}\\) dollars.`, `The price of $${P} covers variable cost but not all cost. Opening loses $${fmt(q * (v + f - P))}, while closing would lose $${fmt(f * q)}.`, `The price of $${P} doesn’t even cover variable cost. Opening loses $${fmt(q * (v + f - P))}, while closing loses only the fixed cost of $${fmt(f * q)}.`][k]] }; } },
      { name: 'The shut-down price', make(r) { const a = r.int(1, 3), q = r.int(2, 9), b = 2 * a * q, m = r.int(4, 30), c = m + a * q * q, F = 10 * r.int(5, 30); return { q: `Total cost is \\(C=${F}+${c}q-${b}q^2+${k1(a)}q^3\\). Below what price does the firm shut down in the short run?`, a: m, alt: (() => { const x = argmax(t => -(c - b * t + a * t * t), 0, 40); return c - b * x + a * x * x; })(), unit: 'dollars', hint: 'Find the lowest point of average variable cost.', steps: [`\\(AVC=${c}-${b}q+${k1(a)}q^2\\). The fixed cost of $${F} doesn’t matter for this decision.`, `It is lowest where \\(-${b}+${2 * a}q=0\\), so \\(q=${q}\\).`, `There \\(AVC=${c}-${b * q}+${a * q * q}=${m}\\) dollars. Below that price, opening loses more than staying closed.`] }; } },
      { name: 'The short-run market price', make(r) { const b = r.int(1, 3), n = r.int(2, 8), N = 2 * b * n * 5, c = r.int(2, 8), q = r.int(3, 9), P = c + 2 * b * q, e = 5 * r.int(1, 6), A = N * q + e * P; return { q: `A market has ${N} identical firms, each with variable cost \\(${c}q+${k1(b)}q^2\\). Market demand is \\(Q=${A}-${e}P\\). What is the short-run price?`, a: P, alt: root(x => A - e * x - N * argmax(t => x * t - c * t - b * t * t, 0, 80), c, A / e), unit: 'dollars', hint: 'Find one firm’s supply at price \\(P\\), multiply by the number of firms, then set it equal to demand.', steps: [`Each firm sets \\(P=${c}+${2 * b}q\\), so \\(q=(P-${c})/${2 * b}\\).`, `All ${N} firms supply \\(${N / (2 * b)}(P-${c})\\).`, `Set \\(${N / (2 * b)}P-${N / (2 * b) * c}=${A}-${e}P\\), so \\(${N / (2 * b) + e}P=${A + N / (2 * b) * c}\\).`, `\\(P=${P}\\) dollars, and each firm makes ${q} units.`] }; } },
      { name: 'How many firms survive?', make(r) { const b = r.int(1, 3), q = r.int(3, 9), F = b * q * q, c = r.int(1, 10), P = c + 2 * b * q, n = r.int(10, 60), e = r.int(1, 8) * 5, A = n * q + e * P; return { q: `Any firm can enter with costs \\(C=${F}+${c}q+${k1(b)}q^2\\). Market demand is \\(Q=${A}-${e}P\\). How many firms are there in the long run?`, a: n, alt: (() => { const x = argmax(t => -(F / t + c + b * t), 0.5, 40), p = F / x + c + b * x; return (A - e * p) / x; })(), unit: 'firms', hint: 'Entry stops when the price equals the lowest average cost.', steps: [`\\(AC=\\dfrac{${F}}{q}+${c}+${k1(b)}q\\) is lowest where it equals \\(MC=${c}+${2 * b}q\\), at \\(q=${q}\\).`, `So the long-run price is \\(${c}+${2 * b}\\times${q}=${P}\\) dollars.`, `Demand at that price is \\(${A}-${e}\\times${P}=${A - e * P}\\) units.`, `Each firm makes ${q}, so there is room for \\(${A - e * P}/${q}=${n}\\) firms.`] }; } },
    ],
    limits: ['Few markets are this pure. It needs many sellers of the same thing, buyers who know every price, and entry that costs nothing extra. Farm goods and some online markets come close.', 'Zero profit here means economic profit. Owners still earn the normal return on their time and money, because that is counted as a cost.', 'If a growing industry bids up the price of land or skilled workers, costs rise with entry, and long-run supply slopes up instead of lying flat.'],
    words: [['Price taker', 'A buyer or seller too small to affect the market price.'], ['Shut-down price', 'The lowest average variable cost. Below it, closing for now loses less.'], ['Economic profit', 'Revenue minus all costs, including what the owners could earn elsewhere.'], ['Free entry', 'New firms can join a market without barriers.']],
  };
})());

/* ---------------------------------------------------------------- monopoly */
(typeof COURSE === 'undefined' ? require('./course.js') : COURSE).add((() => {
  const { fmt, usd, root, argmax, area } = typeof COURSE === 'undefined' ? require('./course.js') : COURSE, k1 = v => v === 1 ? '' : v;
  /* demand turns around (50, 50): P = 50 + b(50 - Q); constant marginal cost c; d = 1 means every buyer pays their own top price */
  const E = p => { const a = 50 + 50 * p.b, P = a - p.b * p.q, qm = (a - p.c) / (2 * p.b), qc = 2 * qm, pi = q => p.d ? (a - p.c) * q - p.b * q * q / 2 : (a - p.b * q - p.c) * q; return { a, P, qm, qc, pi, pm: a - p.b * qm, opt: p.d ? qc : qm, mr: p.d ? P : a - 2 * p.b * p.q, dwl: (qc - p.q) ** 2 * p.b / 2, el: p.q > 0 ? P / (p.b * p.q) : Infinity }; };
  const fix = p => ({ ...p, q: Math.max(0, Math.min(p.q, Math.floor((50 + 50 * p.b) / p.b))) }), near = p => Math.abs(p.q - E(p).opt) <= 0.75;
  return {
    id: 'mi-monopoly', track: 'micro', name: 'Monopoly and markups', blurb: 'Marginal revenue, power and lost trades',
    title: 'How does a single seller set a price?', lead: 'To sell one more unit it must lower the price for everyone. That’s why it stops early. Drag the quantity along the demand curve and look for the top of the profit hill.', see: ['prices', 'auction'], thumbSet: { q: 40 },
    sim: {
      start: { q: 20, b: 1, c: 20, d: 0 }, fix,
      controls: [
        { key: 'q', name: 'Quantity sold', min: 0, max: 120, step: 1 },
        { key: 'b', name: 'Slope of demand', h: 'Flatter means buyers have good alternatives', min: 0.5, max: 2, step: 0.1 },
        { key: 'c', name: 'Marginal cost', min: 10, max: 40, step: 1, f: v => usd(v) },
        { key: 'd', name: 'Pricing', opts: ['One price for all', 'A price for each buyer'] },
      ],
      graphs: [
        { title: 'Demand and marginal revenue', x: [0, 120], y: [0, 150], xl: 'quantity', yl: 'price ($)', fy: v => usd(v), alt: 'Demand, marginal revenue and marginal cost with profit, consumer surplus and deadweight loss shaded',
          draw(G, p) {
            const e = E(p), D = q => e.a - p.b * q, g = e.P >= p.c;
            if (p.d) { if (g) G.area([[0, e.a], [p.q, e.P], [p.q, p.c], [0, p.c]], { c: 'green', a: 0.3 }); else G.area([[0, e.a], [e.qc, p.c], [0, p.c]], { c: 'green', a: 0.3 }); if (p.q > 12) G.lab(Math.min(p.q, e.qc) * 0.36, p.c, 'profit', { dy: -20 }); }
            else { G.area([[0, e.a], [p.q, e.P], [0, e.P]], { c: 'blue', a: 0.22 }).area([[0, e.P], [p.q, e.P], [p.q, p.c], [0, p.c]], { c: g ? 'green' : 'red', a: 0.3 }); if (p.q > 14 && Math.abs(e.P - p.c) > 13) G.lab(p.q / 2, (e.P + p.c) / 2, g ? 'profit' : 'loss', { dy: 5 }); if (p.q > 26 && e.a - e.P > 26) G.lab(p.q * 0.33, e.P + (e.a - e.P) * 0.25, 'buyers', { dy: 4 }); }
            G.area([[p.q, e.P], [e.qc, p.c], [p.q, p.c]], { c: 'red', a: 0.4 }); if (e.dwl > 140 && g) G.lab(p.q + (e.qc - p.q) * 0.33, p.c + (e.P - p.c) * 0.3, 'lost', { c: 'ink', dy: 4 });
            G.hline(p.c, { c: 'gold', label: '' }).curve(() => p.c, { c: 'gold', label: 'MC', at: 0.97 }).curve(q => e.a - (p.d ? 1 : 2) * p.b * q, { c: 'red', w: 2.5, dash: p.d, label: p.d ? '' : 'MR', at: 0.3 }).curve(D, { c: 'blue', label: p.d ? 'Demand = MR' : 'Demand', at: p.d ? 0.4 : 0.8 });
            G.guide(p.q, e.P).seg([p.q, 0], [p.q, Math.max(0, e.mr)], { c: 'red', w: 1.4, dash: 1 }).dot(p.q, e.mr >= 0 ? e.mr : NaN, { c: 'red', r: 5 });
          },
          drag: [{ name: 'Quantity', c: 'blue', at: p => [p.q, E(p).P], move: (p, x) => ({ q: fix({ ...p, q: Math.min(120, Math.round(x)) }).q }) }] },
        { title: 'Profit', x: [0, 120], y: p => p.d ? [-900, 5400] : [-900, 2700], xl: 'quantity', yl: 'profit ($)', fy: v => usd(v), left: 66, alt: 'Profit at every quantity',
          draw(G, p) {
            const e = E(p), hi = Math.min(120, e.a / p.b), z = 25 * Math.min(1, e.opt / 25), y = e.pi(p.q); G.curve(e.pi, { c: 'green', to: hi }).guide(p.q, y);
            const s = e.mr - p.c; G.seg([p.q - z / 2, y - s * z / 2], [p.q + z / 2, y + s * z / 2], { c: 'red', w: 2.5 }).lab(p.q + (p.q > 60 ? -z : z) / 2, y + s * (p.q > 60 ? -z : z) / 2, 'slope = MR − MC', { c: 'red', dx: p.q > 60 ? -8 : 8, dy: -8, anchor: p.q > 60 ? 'end' : 'start' });
          },
          drag: [{ name: 'Quantity', c: 'green', at: p => [p.q, E(p).pi(p.q)], move: (p, x) => ({ q: fix({ ...p, q: Math.min(120, Math.round(x)) }).q }) }] },
      ],
      say: p => {
        const e = E(p); if (p.d) return near(p) ? 'Every buyer whose value beats the cost is served, so no trade is lost. All of the gain goes to the seller.' : e.P > p.c ? `The next buyer would pay ${usd(e.P, 0)} and costs ${usd(p.c)} to serve. Lowering their price doesn’t touch anyone else’s, so sell more.` : `The last buyer pays ${usd(e.P, 0)}, less than the ${usd(p.c)} they cost. Sell less.`;
        return near(p) ? `This is the top of the hill. Marginal revenue equals marginal cost, and the price is ${usd(e.P - p.c)} above cost.` : e.mr > p.c ? `One more unit adds ${usd(e.mr, 0)} of revenue and ${usd(p.c)} of cost, so sell more.` : e.mr >= 0 ? `One more unit adds only ${usd(e.mr, 0)} of revenue but ${usd(p.c)} of cost. Hold back.` : `Demand is inelastic here. Selling one more unit cuts revenue by ${usd(-e.mr, 0)}, so no monopolist would stay at this point.`;
      },
      out: p => { const e = E(p); return [[p.d ? 'Lowest price charged' : 'Price', usd(e.P)], ['Profit', usd(e.pi(p.q), 0)], p.d ? ['Consumer surplus', usd(0)] : ['Lerner index', e.P > 0 ? fmt((e.P - p.c) / e.P) : 'none', 'markup over price'], ['Deadweight loss', usd(e.dwl, 0)]]; },
      goals: [
        { t: 'With one price for all, find the most profitable quantity', done: p => !p.d && near(p) },
        { t: 'Weaken the seller until its best price has a Lerner index below 0.4', done: p => { const e = E(p); return !p.d && near(p) && (e.P - p.c) / e.P < 0.4; } },
        { t: 'Let the seller charge each buyer their own price, and leave no trade unmade', done: p => !!p.d && near(p) },
      ],
    },
    argument: [
      { t: 'Revenue is price times quantity, and the price falls as more is sold. By the product rule, one more unit brings in its own price, minus the cut given to everyone else. So marginal revenue lies below demand and falls twice as fast.', tex: 'MR=\\frac{d}{dQ}\\big[(a-bQ)Q\\big]=P-bQ=a-2bQ', set: {}, g: 0 },
      { t: 'Profit is greatest where marginal revenue equals marginal cost \\(c\\). Read the price off the demand curve above that point, not off the \\(MR\\) curve.', tex: 'a-2bQ=c\\;\\Rightarrow\\;Q_m=\\frac{a-c}{2b},\\quad P_m=\\frac{a+c}{2}', set: { q: 40 }, g: 0 },
      { t: 'For any demand curve, take \\(P\\) out as a factor and the elasticity appears. If \\(|\\varepsilon|<1\\) then marginal revenue is negative, so a monopolist never stays on the inelastic part of demand.', tex: 'MR=P+Q\\frac{dP}{dQ}=P\\left(1-\\frac1{|\\varepsilon|}\\right)', set: { q: 62 }, g: 0 },
      { t: 'Set that equal to marginal cost and rearrange. The markup as a share of the price is the Lerner index. The easier it is for buyers to leave, the smaller it gets, and it’s zero for a price taker.', tex: 'L=\\frac{P-MC}{P}=\\frac1{|\\varepsilon|}', set: { b: 0.5, q: 55 }, g: 0 },
      { t: 'Units between \\(Q_m\\) and the competitive quantity \\(Q_c\\) are worth more than they cost, but aren’t made. The profit is a transfer from buyers. This triangle is a loss to everyone.', tex: 'DWL=\\tfrac12(P_m-c)(Q_c-Q_m)=\\frac{(a-c)^2}{8b}', set: { q: 40 }, g: 0 },
      { t: 'A seller who can tell groups apart, and stop resale, sets \\(MR=MC\\) in each, so the less elastic group pays more. If it could charge every buyer their full value, it would serve all of them. Nothing is lost, but buyers keep no surplus.', tex: 'P_1\\left(1-\\frac1{|\\varepsilon_1|}\\right)=P_2\\left(1-\\frac1{|\\varepsilon_2|}\\right)=MC', set: { d: 1, q: 80 }, g: 0 },
    ],
    example: { q: 'A monopolist faces demand \\(P=100-Q\\) and has a constant marginal cost of $20. Find its price, its profit, the Lerner index and the deadweight loss.', steps: ['Revenue is \\(100Q-Q^2\\), so \\(MR=100-2Q\\).', 'Set \\(100-2Q=20\\), so \\(Q_m=40\\). Demand gives \\(P_m=60\\).', 'Profit, before any fixed cost, is \\((60-20)\\times40=1600\\) dollars.', 'The Lerner index is \\((60-20)/60=2/3\\). Check with the elasticity at that point: \\(|\\varepsilon|=1\\times\\frac{60}{40}=1.5\\), and \\(1/1.5=2/3\\).', 'With price equal to marginal cost, \\(Q_c=80\\). The deadweight loss is \\(\\tfrac12\\times(60-20)\\times(80-40)=800\\) dollars.'] },
    practice: [
      { name: 'The monopoly price', make(r) { const b = r.int(1, 5), q = r.int(4, 25), c = r.int(2, 30), a = c + 2 * b * q; return { q: `A monopolist faces demand \\(P=${a}-${k1(b)}Q\\) and has a constant marginal cost of $${c}. What price does it charge?`, a: a - b * q, alt: argmax(P => (P - c) * (a - P) / b, 0, a), unit: 'dollars', hint: 'Marginal revenue has the same intercept as demand and twice the slope.', steps: [`\\(MR=${a}-${2 * b}Q\\).`, `Set it equal to ${c}: \\(Q=${q}\\).`, `Read the price off demand: \\(P=${a}-${b * q}=${a - b * q}\\) dollars.`] }; } },
      { name: 'The deadweight loss of monopoly', make(r) { const b = r.int(1, 4), q = 2 * r.int(3, 12), c = r.int(2, 30), a = c + 2 * b * q; return { q: `Demand is \\(P=${a}-${k1(b)}Q\\) and marginal cost is constant at $${c}. How large is the deadweight loss when a single-price monopolist serves this market?`, a: b * q * q / 2, alt: area(x => a - b * x - c, argmax(x => (a - b * x - c) * x, 0, a / b), root(x => a - b * x - c, 0, a / b)), unit: 'dollars', hint: 'Compare the monopoly quantity with the quantity where demand meets marginal cost.', steps: [`Monopoly: \\(${a}-${2 * b}Q=${c}\\), so \\(Q_m=${q}\\) and \\(P_m=${a - b * q}\\) dollars.`, `Competition: \\(${a}-${k1(b)}Q=${c}\\), so \\(Q_c=${2 * q}\\).`, `\\(DWL=\\tfrac12\\times(${a - b * q}-${c})\\times(${2 * q}-${q})=${b * q * q / 2}\\) dollars.`] }; } },
      { name: 'Price from an elasticity', make(r) { const e = r.pick([1.5, 2, 2.5, 3, 4, 5, 6]), k = r.int(2, 12), c = +(k * (e - 1) * 2).toFixed(2), P = c * e / (e - 1); return { q: `A firm’s customers have a constant price elasticity of demand of ${fmt(-e)}. Its marginal cost is $${fmt(c)}. What price earns it the most?`, a: P, alt: Math.exp(argmax(z => { const x = Math.exp(z); return (x - c) * x ** -e; }, Math.log(c), Math.log(c * 12))), unit: 'dollars', hint: 'Use the Lerner index: the markup over the price is one over the elasticity.', steps: [`\\(\\dfrac{P-${fmt(c)}}{P}=\\dfrac1{${e}}\\).`, `So \\(P\\left(1-\\dfrac1{${e}}\\right)=${fmt(c)}\\), and \\(P=${fmt(c)}\\times\\dfrac{${e}}{${fmt(e - 1)}}=${fmt(P)}\\) dollars.`] }; } },
      { name: 'Is this price right?', make(r) { const k = r.int(0, 2), [P, e, c] = r.pick([[[40, 0.8, 5], [30, 0.6, 4], [60, 1.2, 25], [50, 1.25, 20]], [[60, 3, 25], [80, 4, 40], [30, 2, 9], [50, 5, 30]], [[60, 3, 40], [80, 4, 60], [30, 2, 15], [50, 5, 40]]][k]), mr = P * (1 - 1 / e); return { q: `A monopolist charges $${P}. At that price the elasticity of demand has size ${e}, and marginal cost is $${c}. What should it do to earn more?`, opts: ['Raise the price', 'Lower the price', 'Nothing, the price is right'], right: k, keepOrder: true, steps: [`Marginal revenue is \\(P(1-1/|\\varepsilon|)=${P}\\times(1-1/${e})=${fmt(mr).replace('−', '-')}\\) dollars.`, [`That is below marginal cost, so the last units sold lose money. Sell fewer at a higher price.${e < 1 ? ' With inelastic demand this is always true: a higher price raises revenue and cuts cost.' : ''}`, `That is above the marginal cost of $${c}, so extra units would pay. Lower the price and sell more.`, 'That equals marginal cost, so no small change can help.'][k]] }; } },
      { name: 'Two groups, two prices', make(r) { const c = 2 * r.int(1, 8), q1 = r.int(5, 20), q2 = r.int(5, 20), b1 = r.int(1, 3), b2 = r.int(1, 3), a1 = c + 2 * b1 * q1, a2 = c + 2 * b2 * q2, a = b1 * q1 * q1 + b2 * q2 * q2; return { q: `A cinema sells to adults, with demand \\(P=${a1}-${k1(b1)}Q\\), and to students, with demand \\(P=${a2}-${k1(b2)}Q\\). Each seat costs $${c} to serve, and there are plenty. If it can charge the groups different prices, what is its highest total profit?`, a, alt: [[a1, b1], [a2, b2]].reduce((s, [A, B]) => { const P = argmax(x => (x - c) * (A - x) / B, 0, A); return s + (P - c) * (A - P) / B; }, 0), unit: 'dollars', hint: 'Treat each group as its own market.', steps: [`Adults: \\(${a1}-${2 * b1}Q=${c}\\), so \\(Q=${q1}\\) and \\(P=${a1 - b1 * q1}\\) dollars. Profit is \\(${b1 * q1}\\times${q1}=${b1 * q1 * q1}\\) dollars.`, `Students: \\(${a2}-${2 * b2}Q=${c}\\), so \\(Q=${q2}\\) and \\(P=${a2 - b2 * q2}\\) dollars. Profit is \\(${b2 * q2}\\times${q2}=${b2 * q2 * q2}\\) dollars.`, `The total is \\(${b1 * q1 * q1}+${b2 * q2 * q2}=${a}\\) dollars.`] }; } },
      { name: 'Undoing a monopoly', make(r) { const b = r.int(1, 4), n = r.int(5, 25), c = b * n + r.int(1, 20), a = c + b * n; return { q: `Demand is \\(P=${a}-${k1(b)}Q\\), and a monopolist has a constant marginal cost of $${c}. What subsidy per unit, paid to the monopolist, would make it choose the quantity that’s best for society?`, a: a - c, alt: root(s => argmax(x => (a - b * x - c + s) * x, 0, 2 * a / b) - (a - c) / b, 0, 2 * (a - c)), tol: 0.1, unit: 'dollars', hint: 'The subsidy lowers the marginal cost the firm sees. Marginal revenue must equal that at the efficient quantity.', steps: [`The efficient quantity has \\(P=MC\\): \\(${a}-${k1(b)}Q=${c}\\), so \\(Q_c=${n}\\).`, `Marginal revenue there is \\(${a}-${2 * b}\\times${n}=${a - 2 * b * n}\\) dollars.`, `The firm chooses it only if its own marginal cost is that low: \\(${c}-s=${a - 2 * b * n}\\), so \\(s=${a - c}\\) dollars.`, 'It removes the deadweight loss but pays public money to a firm that is already profitable, so price rules or new competitors are usually tried first.'] }; } },
    ],
    limits: ['It takes the monopoly as given. The fight to win or keep one, through lobbying or blocking rivals, can waste more than the triangle shows.', 'It looks at one moment. The hope of a temporary monopoly, such as a patent, can pay for inventions that wouldn’t exist otherwise.', 'Most firms with some power over price also watch a few rivals. That needs game theory.'],
    words: [['Marginal revenue', 'The change in revenue from selling one more unit.'], ['Lerner index', 'Price minus marginal cost, as a share of the price.'], ['Market power', 'Being able to set a price above marginal cost without losing every customer.'], ['Price discrimination', 'Charging buyers different prices for reasons other than cost.']],
  };
})());
