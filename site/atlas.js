/* Economics atlas: the map on the cover, one plate at a time, and the routes between them */
{
const { $, rgb, still, redraws } = EMAPI, { FIELDS, PLATES, LINKS, ids, lay, routes } = MAP;
let sections = [...document.querySelectorAll('section')], full = false; const q = id => $(id).querySelector('h2').textContent;
let done = {}; const read = () => { try { done = JSON.parse(localStorage.getItem('em-done') || '{}'); } catch {} };

const art = (id, c) => typeof ART === 'undefined' ? '' : ART.svg('at-' + id, c), pic = id => `pics/${id}-${rgb('--bg')[0] < 100 ? 'd' : 'l'}.webp`, tint = id => `--f:${FIELDS[PLATES[id][0]][1]}`, card = (id, why) => `<a class="card" data-go="${id}" href="#${id}" style="${tint(id)}">${art(id) ? `<div class="th pt">${art(id)}</div>` : `<img src="${pic(id)}" data-pic="${id}" alt="" loading="lazy" width="640" height="400">`}<span><b>${PLATES[id][1]}</b>${why || q(id)}</span></a>`;
const peek = id => { routes(id); const e = $('peek'), [x, y] = MAP.spots[id], W = $('map').clientWidth, H = $('map').clientHeight; e.style.cssText = tint(id); e.querySelector('img').src = pic(id); e.querySelector('span').textContent = q(id); e.hidden = false; e.style.left = (x + 60 + 270 < W ? x + 60 : x - 60 - 270) + 'px'; e.style.top = Math.max(10, Math.min(H - e.offsetHeight - 16, y - 90)) + 'px'; }, unpeek = () => { $('peek').hidden = true; routes(null); };
$('places').addEventListener('pointerover', e => { const a = e.target.closest('.place'); if (a && e.pointerType === 'mouse') peek(a.id.slice(3)); }); $('places').addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && e.target.closest('.place')) unpeek(); });
$('places').addEventListener('focusin', e => { if (e.target.matches('.place:focus-visible')) peek(e.target.id.slice(3)); }); $('places').addEventListener('focusout', unpeek);
$('index').innerHTML = ids.map(id => card(id)).join('') + '<a class="card test" href="#recap">' + art('recap') + '<div><b>Test yourself</b><span>21 headlines. Which idea is behind each one?</span></div></a>';
redraws.push(() => document.querySelectorAll('[data-pic]').forEach(e => { const u = pic(e.dataset.pic); if (e.getAttribute('src') !== u) e.src = u; }));
ids.forEach(id => $(id).style.setProperty('--f', FIELDS[PLATES[id][0]][1])); ids.forEach(id => $(id).querySelector('.band .in').insertAdjacentHTML('beforeend', art(id, 'live') || `<svg viewBox="0 0 40 40" aria-hidden="true">${PLATES[id][4]}</svg>`));

/* the page of ideas: each one with its place's picture */
$('recap').querySelector('.band .in').insertAdjacentHTML('beforeend', art('recap', 'live'));
'cities prices beach trade fishing trust growth losses tomorrow herd eggs galton ruin neighbours cascade yard households contagion debt chaos inflation traffic auction voting matching lemons smoke lending web'.split(' ').forEach((id, i) => { const li = $('recap').querySelectorAll('ol>li')[i], h = li.querySelector('h3'); li.style.cssText = tint(id); h.innerHTML = `<a href="#${id}">${h.innerHTML}</a>`; li.insertAdjacentHTML('afterbegin', `<div class="th pt">${art(id)}</div>`); });
$('recap').querySelector('[data-news]').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); $('news').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

/* ---------------------------------------------------------------- One plate at a time */
let now = ''; const ARROW = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9H15M9 3l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const has = id => sections.some(s => s.id === id), root = document.documentElement, HOME = document.title, NAME = 'Economics atlas';
/* lessons that build on a place; they arrive after the map does */
const deeper = id => { const deep = COURSE.all.filter(l => l.see?.includes(id)).map(l => [l.see.indexOf(id) - 3 * new RegExp(id.slice(0, 4), 'i').test(l.name + l.title + l.blurb), l]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, 6); if (deep.length) $('on').querySelector('.in').insertAdjacentHTML('beforeend', `<h2 style="margin-top:28px">Dive deeper</h2><div class="les n4" style="margin-top:18px">${deep.slice(0, 4).map(l => COURSE.card(l)).join('')}</div>`); };
/* #deeper-finance opens the courses at finance; #degree is the old name of #deeper */
let homeY = 0; const show = (id, top = true) => { const part = id.match(/^deeper-(\w+)$/)?.[1]; if (id === 'degree') try { history.replaceState(null, '', '#deeper'); } catch {} if (part || id === 'degree') id = 'deeper'; if (now === 'home' && id !== 'home') homeY = scrollY; page(id, top); if (part && now === 'deeper') COURSE.jump(part); };
function page(id, top) {
  if (!has(id) && !full && /^(deeper|words|exam-.+|[a-z]{2}-.+)$/.test(id)) { now = ''; root.classList.add('opening'); return; } /* a lesson that is still on its way */
  root.classList.remove('opening');
  if (!has(id)) id = 'home'; if (id === now) return; now = id; sections.forEach(s => { s.hidden = s.id !== id; }); const P = PLATES[id], bar = $('bar');
  bar.hidden = id === 'home'; $('on').hidden = !P; bar.style.setProperty('--f', P ? FIELDS[P[0]][1] : id === 'recap' ? '#ffd76e' : '#fff');
  const C = P || id === 'home' || id === 'recap' ? null : COURSE.open(id);
  if (P) {
    const mates = ids.filter(i => PLATES[i][0] === P[0]), next = ids[(ids.indexOf(id) + 1) % ids.length], near = LINKS.filter(l => l[0] === id || l[1] === id).map(l => [l[0] === id ? l[1] : l[0], l[2]]);
    $('tabs').innerHTML = `<b>${FIELDS[P[0]][0]}</b>` + mates.map(i => `<a href="#${i}"${i === id ? ' aria-current="page"' : ''}>${PLATES[i][1]}</a>`).join('');
    const why = near.find(n => n[0] === next), stops = [[next, why?.[1]], ...near.filter(n => n[0] !== next)];
    $('on').innerHTML = `<div class="in"><h2>Sail on from here</h2><div class="routes">${stops.map(([i, w]) => card(i, w)).join('')}</div></div>`; deeper(id); $('next').hidden = false; $('next').href = '#' + next; $('next').innerHTML = `<span>Next: ${PLATES[next][1]}</span><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9H15M9 3l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`; $('next').setAttribute('aria-label', 'Next: ' + PLATES[next][1]);
    const cur = $('tabs').querySelector('[aria-current]'); $('tabs').scrollLeft = cur.offsetLeft - $('tabs').offsetLeft - $('tabs').clientWidth / 2 + cur.offsetWidth / 2;
  } else if (C) {
    bar.style.setProperty('--f', C.f); $('tabs').innerHTML = C.tabs; $('next').hidden = !C.next; if (C.next) { $('next').href = C.next[0]; $('next').innerHTML = `<span>${C.next[1]}</span>` + ARROW; }
    const see = (C.see || []).filter(i => PLATES[i]); $('on').hidden = !see.length && !C.onward; if (see.length || C.onward) $('on').innerHTML = `<div class="in">${C.onward || ''}${see.length ? '<h2>See it on the map</h2>' : ''}<div class="routes">${see.map(i => card(i)).join('')}</div></div>`;
    const cur = $('tabs').querySelector('[aria-current]'); $('tabs').scrollLeft = cur ? cur.offsetLeft - $('tabs').offsetLeft - $('tabs').clientWidth / 2 + cur.offsetWidth / 2 : 0;
  } else { $('tabs').innerHTML = '<b>Test yourself</b>'; $('next').hidden = true; }
  const head = id !== 'home' && $(id).querySelector('h1,h2')?.textContent; document.title = head ? head + ' | ' + NAME : HOME; dispatchEvent(new CustomEvent('open-view', { detail: id }));
  if (top) scrollTo({ top: 0, behavior: 'instant' }); if (id === 'home') { lay(); mark(); } requestAnimationFrame(() => { dispatchEvent(new Event('resize')); redraws.forEach(f => { try { f(); } catch {} }); });
}
const mark = EMAPI.mark = () => { read(); const n = ids.filter(i => i in done).length; ids.forEach(i => $('at-' + i).classList.toggle('done', i in done)); document.querySelectorAll('#index [data-go]').forEach(a => a.classList.toggle('done', a.getAttribute('href').slice(1) in done)); $('been').textContent = n ? `${n} of ${ids.length} places visited` : `${ids.length} places to visit`; };
const from = () => { let h = ''; try { h = location.hash.slice(1); } catch {} return h || 'home'; };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; e.preventDefault(); const id = a.getAttribute('href').slice(1), go = () => { show(id); try { history.pushState(null, '', '#' + id); } catch {} }, m = $('map');
  if (now !== 'home' || !a.matches('.place,.stn,.far') || still) return go();
  if (m.dataset.fly) return; m.dataset.fly = 1; unpeek(); const mr = m.getBoundingClientRect(), ar = a.getBoundingClientRect(), x = ar.left + ar.width / 2 - mr.left, y = ar.top + 26 - mr.top; m.style.transformOrigin = `${x}px ${y}px`; const f = m.animate([{ transform: 'scale(1)' }, { transform: 'scale(7)', opacity: 1, offset: 0.8 }, { transform: 'scale(9)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.6,0,.8,.4)' }); f.onfinish = f.oncancel = () => { delete m.dataset.fly; go(); }; });
addEventListener('popstate', () => { const y = homeY; show(from()); if (now === 'home') scrollTo({ top: y, behavior: 'instant' }); }); addEventListener('hashchange', () => show(from()));
addEventListener('resize', () => { if (now === 'home') lay(); }); redraws.push(() => { if (now === 'home') lay(); });
MAP.ready = true; show(from(), false); mark();
/* the lessons come last, in the background, so that the map never waits for them */
const LATE = 'c-maths c-micro c-games c-macro c-metrics c-maths2 c-micro2 c-macro2 c-metrics2 c-finance c-world c-public c-behave c-industry c-banks c-green c-history c-cities c-politics c-design c-complex c-finance2 c-behave2 c-world2 c-public2 c-tools art-maths art-metrics art-world art-new art-more campus'.split(' ');
Promise.all(LATE.map(f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f + '.js'; s.async = false; s.onload = ok; s.onerror = no; document.body.append(s); }))).then(() => {
  COURSE.start(); sections = [...document.querySelectorAll('section')]; full = true; dispatchEvent(new Event('courses')); if (root.classList.contains('opening')) show(from()); else if (PLATES[now]) deeper(now);
}).catch(() => { full = true; if (root.classList.contains('opening')) show('home'); const e = $('err'); e.hidden = false; e.textContent = 'The lessons did not load. Check your connection, then reload the page.'; });
}
