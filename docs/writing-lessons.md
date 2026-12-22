# Writing a lesson

Each lesson is one `COURSE.add({...})` call in a `site/c-*.js` file. `course.js` turns it into a page. The best way in is to read a finished lesson first: `mi-tax` in `site/c-micro.js` shows the whole shape, including the opening line that finds `COURSE` in both the browser and Node.

If you add a new `c-*.js` file, add it to `LATE` in `site/atlas.js` and to the list in `test/lessons.js`. A lesson's drawing goes in one of the `site/art-*.js` files, under the lesson's id.

## Fields
- `id` (e.g. `ma-slope`; prefix ma/mi/ga/mc/me/fi/wo/pu/be/in/ba/gr/hi/ci/po/de/cx), `track` (maths | micro | macro | metrics | finance | world | public | behave | industry | banks | green | history | cities | politics | design | complexity), `name` (≤30 chars), `blurb` (≤60), `title` (a plain question or claim, short), `lead` (1–2 sentences), `see` (ids of related map places), optional `argTitle`, `thumb` (graph index for the card), `thumbSet`.
- Map places: prices beach trade fishing trust growth households inflation debt losses tomorrow herd eggs galton ruin contagion chaos cities neighbours cascade yard traffic auction voting matching lemons smoke lending web.
- `sim.start`: all numeric state. `sim.fix(p)` optional, returns repaired state. `sim.snap`: keys that must jump, not glide.
- `sim.controls`: slider `{key,name,h?,min,max,step,f?}`; choice `{key,name,opts:['A','B']}` (value is the index; keep labels short); switch `{key,name,toggle:true}`. 2 to 4 controls is plenty.
- `sim.graphs`: 1 or 2 graphs `{title?, alt?, x:[lo,hi]|fn(p), y, xl, yl, fx?, fy?, left?, noTicks?, xt?, draw(G,p), drag?:[{name,c,at:p=>[x,y],move:(p,x,y)=>({key:value})}]}`. `move` must clamp and round to the slider's range. With custom y labels longer than 6 characters set `left` (about 8px per character + 14).
- `G` (chainable): `curve(fn|points,{c,w,dash,from,to,label,at,a})`, `area(points,{c,a,label})`, `between(f,g|number,a,b,{c,a,label})`, `seg(a,b,{c,w,dash,arrow,label})`, `dot(x,y,{c,r,hollow,label,dx,dy})`, `dots(points,{c,r,a})`, `bars([[x0,x1,h]],{c,a,gap})`, `guide(x,y,{xl,yl,c})` (dashed to both axes), `tick('x'|'y',at,text,c)`, `vline(x,{label,c})`, `hline(y,{label,c})`, `lab(x,y,text,{c,dx,dy,anchor})`; also `G.thumb`, `G.x0…y1`.
- Colours: blue, red, green, gold, violet, ink, soft. Keep one meaning per colour within a lesson, and label curves directly.
- `sim.say(p)`: one or two plain sentences on what the graph shows right now (it must be right in every state). `sim.out(p)`: up to 4 `[label, value, small?]`. `sim.html(p)` optional: extra HTML such as a payoff table (`<table class="gm">`, cells may use class `best` / `eqm`).
- `sim.goals`: 2–3 `{t, done(p)}` tasks that make people work the graph. None may be true at the start; each must be reachable.
- `sim.play`: `{name, every (seconds), step(p) => changes | null}`; `sim.buttons`: `{name,set(p)=>changes,jump?}`.
- `argument`: 4–6 `{t, tex?, set?}`: a real derivation at degree level, each step justified in words. `set` moves the graph (applied on top of `start`).
- `example`: `{q, steps:[…]}` with full working and numbers.
- `practice`: 4–6 `{name, make(r)}`. Numeric: return `{q, a, alt, unit?, pre?, tol?, hint, steps}`. `alt` is the same answer worked out a genuinely different way (brute force, `C.root`, `C.argmax`, `C.area`, simulation of the accounting), never the same formula retyped. Choose numbers so answers are clean or say how to round ("to 2 decimals"). Choice: `{q, opts, right, steps, keepOrder?}`; vary the question itself. Mix calculation, reading a graph or table, and judgement. The last one or two should be exam-hard.
- `r`: `r()`, `r.int(a,b)`, `r.pick(list)`, `r.step(lo,hi,h)`, `r.gauss()`, `r.shuffle(list)`. Tools on COURSE: `fmt(v,d) usd(v,d) pct(share,d) rng(seed) root(f,a,b) argmax(f,a,b) area(f,a,b)`.
- `limits`: 2–3 honest sentences on where the model breaks. `words`: 3–5 `[term, meaning]`.

## Writing and maths
Readers finished high school and now want degree level. Plain, short sentences; define a term the first time. No em dashes, no emoji, no hype, no "simply" or "just". American dollars, British-neutral spelling as in the model. Inline maths in `\\( … \\)`; no bare `$` inside maths (write "dollars" outside). Follow standard textbook results and conventions; if a real-world number or study is cited it must be true, so prefer invented examples or say "typical".

## Common mistakes
- Captions (`sim.say`) false in some slider state: a story told for the usual case shown when prices fell, a curve sloped the other way, a policy overshot, or a sample showed the opposite. Base every sentence on the computed state, not on which slider was moved, and step through the corners.
- Treating a slope at a point as the cost of a whole extra unit. Say "is rising by about $15 per unit".
- Solution sentences that only fit some random draws, ties between two limits, impossible values (negative prices), and "Stay where you are" keys spoiled by rounding.
- Multiple choice with two defensible answers, or a question that leaves out how something is paid for or what is held fixed.
- Goals that are only just unreachable at the slider's end.
- `alt` shares no formula with `a`. Whole-number answers are marked to within 0.4; set `tol` if that is wrong. Text on phones wraps, so avoid long unbroken formulas in solutions and keep tables to about five narrow columns.
- 140 lessons exist already. Build on them rather than repeating them, and refer to one by its name where it helps.
- The ids so far: run `grep -ho "id: '[a-z]*-[a-z0-9]*'" site/c-*.js`.

- A slider that only matters in one mode gets `when: p => ...` (it hides when false).
- Every argument step with a `set` is now shown with its own small picture, drawn from that state without labels. The engine picks the graph; add `g: 0` or `g: 1` next to `set` when a step is about one of them. Choose sets so consecutive steps give visibly different, telling pictures.
- An assumption missing from an exam question (who pays, naive or not, hire in any case) was the most common fault. Flat statements such as "people wait until the end" must hold for the numbers given.

## Check it

```bash
npm install
npm run build
npm test
```

`npm run build` rewrites the plain page of each lesson in `site/learn/`, with the sitemap and `llms.txt`. The tests fail if you forget it. They also check the formulas, the corners of every slider, and 300 random draws of each problem, comparing every answer with its second calculation. Then open the lesson in a browser at a desktop and a phone width, in light and dark, and make sure the text matches the graph at the extremes.
