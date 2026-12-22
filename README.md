# Economics atlas

Learn economics by playing with it. Start on a drawn map of seven islands, with no economics needed. Then sail south to a continent of ice and dive deeper into full courses with graphs, derivations and exams.

**Live at https://economics-atlas.timb.dev**

[![The map: seven islands, with a place on each for every simulation](docs/map.webp)](https://economics-atlas.timb.dev)

## What's inside

**The map: 29 small worlds.** Each one asks you to guess first, then lets you run a live simulation to find out: why good used cars vanish from the market, how a new road can make traffic worse, how one bank's failure spreads.

![The south of the map: a continent of ice with a flag for each course](docs/south.webp)

**Dive deeper: 140 lessons in sixteen courses.** Every lesson has graphs you can drag, a step-by-step argument, a worked example, and practice problems with fresh numbers each time and full solutions. Each course ends in an exam, and an A to Z explains more than 600 terms.

| | |
| --- | --- |
| ![A lesson on who really pays a tax, with a draggable supply and demand graph](docs/lesson.webp) | ![The courses drawn as a landscape with a railway running through it](docs/courses.webp) |
| A lesson: who really pays a tax? | The sixteen courses |

![The used-car market simulation in dark mode](docs/place-dark.webp)

The courses:

- **Foundations:** maths for economists, microeconomics, macroeconomics, statistics and econometrics
- **Money:** finance; money, banks and crises
- **People and society:** behavioural economics; work, tax and welfare; politics and power; economic history
- **Places and planet:** trade and development, cities and housing, environment and energy
- **Strategy and systems:** firms and industry, market design, complexity and networks

It works on phones, in light and dark, and with a keyboard. There is no account, and your progress stays in your own browser.

## Run it

It is a static site. Any web server will do:

```bash
python3 -m http.server 8080 --directory site
```

Then open http://localhost:8080. The page loads [KaTeX](https://katex.org) from cdnjs and the Literata typeface from Google Fonts, so it needs an internet connection the first time.

## How it is made

Plain JavaScript, CSS, canvas, WebGL and SVG. No framework.

| Path | Contents |
| --- | --- |
| `site/index.html` | The page and its main styles |
| `site/map.js`, `atlas.js` | The map, drawn before anything else loads, and moving between pages |
| `site/engine.js` | The economic models behind the map, with no drawing code |
| `site/app.js`, `more.js`, `games.js` and others | The simulations and their stories |
| `site/course.js` | Turns a lesson into a page: graphs, practice, exams, dictionary |
| `site/c-*.js` | The lessons, one file per course or part of one |
| `site/art*.js`, `scenery.js`, `campus.js` | The drawings, all made in code |
| `site/learn/` | A plain page for every lesson, course and place, made by `npm run build` |
| `tools/build-pages.js` | Writes those pages, `sitemap.xml`, `robots.txt` and `llms.txt` |
| `test/` | Checks for the models and the lessons |

### Tests

```bash
npm install
npm test
```

The models are checked against known results. For lessons, the tests render every formula, try the corners of every slider and draw each practice problem 300 times. Every numeric answer is compared with a second calculation done a different way.

### Add a lesson

A lesson is a single object: its graphs, controls, argument and problems. [docs/writing-lessons.md](docs/writing-lessons.md) explains the format and the common mistakes.

## Search engines and assistants

The atlas itself is one page, so every lesson, course and place also has a [plain page](https://economics-atlas.timb.dev/learn/) of its own, with the full text, the graph and the maths, structured data and a link to the live version. There is a [sitemap](https://economics-atlas.timb.dev/sitemap.xml) and an [llms.txt](https://economics-atlas.timb.dev/llms.txt). After changing a lesson, run `npm run build` and commit the result.

## Analytics

The live site uses Google Analytics to count visits and which lessons are opened, with advertising features off. It runs only on `economics-atlas.timb.dev`. To use your own property, change the host name and measurement ID in `site/analytics.js`, or delete the file and its script tag to go without.

## Limits

These are teaching models. Most numbers are invented to make an idea clear, and each lesson ends by saying where its model breaks down. Nothing here is financial advice. If you find an error, please [open an issue](https://github.com/timborovkov/economics-atlas/issues).

Built with [Claude Code](https://claude.com/claude-code).

## Licence

[MIT](LICENSE). KaTeX (MIT) and Literata (SIL Open Font License) are loaded from their own hosts and keep their own licences.
