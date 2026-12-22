/* The guess-first questions. Each answer runs the real experiment, then explains it. */
{
const $ = id => document.getElementById(id);
const set = o => { for (const [id, v] of Object.entries(o)) { $(id).value = v; $(id).dispatchEvent(new Event('input', { bubbles: true })); } };
const LESSONS = {
  cities: {
    q: 'Suppose moving goods gets much cheaper, with better roads and bigger ships. What happens to the cities?',
    a: ['More, smaller cities', 'Fewer, bigger cities', 'No difference'], right: 1,
    run() { set({ cTau: 8, cMu: 0.45, cSig: 5, cPsi: 0.03 }); $('cReset').click(); },
    why: 'The map is restarting with cheap transport. Give it half a minute. You should see about a dozen giants where there were over 40 towns. If goods travel cheaply, a firm in one big city can serve everybody, so there is no need for a town in every valley.',
  },
  prices: {
    q: 'Coffee settles near $5. To help buyers, the government bans charging more than $3. How many cups get sold?',
    a: ['More, since it’s cheaper', 'About the same', 'Fewer'], right: 2,
    run() { set({ mCap: 3, mTax: 0, mWant: 0, mCost: 0 }); },
    why: 'Sales fall by half, from about 20 cups a day to 10. More people want a $3 coffee, but shops that need more than $3 to cover costs stop selling. The lucky ten do get a bargain. Around 19 others would happily pay and go without. Slide the cap back up to undo it.',
  },
  beach: {
    q: 'They start well spread out, 25 metres in from each end. If each one keeps moving to win more customers, where do they end up?',
    a: ['Right where they started', 'At opposite ends', 'Side by side in the middle'], right: 2,
    run() { EMAPI.beach(); },
    why: 'Side by side. Step towards the middle and you keep everyone behind you while taking a few from your rival. They do the same, until you are back to back. Each still sells to half the beach, but people walk twice as far. Now try three sellers.',
  },
  trade: {
    q: 'Swift’s workers are better at fishing and at baking. If the two islands trade, who can end up eating more?',
    a: ['Only Swift, the stronger one', 'Only Steady, the weaker one', 'Both of them'], right: 2,
    run() { EMAPI.trade(); },
    why: 'Both: 24 meals instead of 18 for Swift, and 18 instead of 12 for Steady. Every loaf Swift bakes costs it 2 fish it could have caught. For Steady a loaf costs only half a fish. So Steady bakes, Swift mostly fishes, and they swap. What counts isn’t who is best, but who gives up least.',
  },
  fishing: {
    q: 'Every captain is sensible and just wants to earn a living. Anyone can join. What happens to the lake?',
    a: ['Boats and fish find a balance', 'It is fished empty', 'It fills up with fish'], right: 1,
    run() { EMAPI.lake(); },
    why: 'Watch it happen: within 20 years the lake is empty, though nobody wanted that. Good catches attract boats faster than fish can breed. Now set the most boats allowed to 15 and start again. Over 60 years the lake gives four times as many fish. Doing less, together, gets everyone more.',
  },
  trust: {
    q: 'One cheat appears in a world of honest people, and cheating pays almost double. What does the world look like 100 rounds later?',
    a: ['All cheats', 'Honest again, the cheat dies out', 'A shifting mix that never settles'], right: 2,
    run() { EMAPI.trust(); },
    why: 'It never settles, and it is strangely beautiful. Cheats do well at the edges, but once they are surrounded by other cheats there is no one left to exploit. Honest people in a group keep each other going. Now press “Strangers” and watch honesty collapse.',
  },
  growth: {
    q: 'Your town improves by 3% a year and Steadyville by 1%. After 100 years, how much more does your town earn?',
    a: ['About twice as much', 'About 3 times as much', 'More than 6 times as much'], right: 2,
    run() { EMAPI.grow(); },
    why: 'More than 6 times. Each year’s growth builds on all the years before, so a small gap snowballs. Now set ideas back to 1% and double the savings to 40%. Your town pulls ahead for a while, then the lead stops growing: each extra machine helps less than the last, while better ideas keep adding up.',
  },
  households: {
    q: 'The government takes 20% of all earnings and shares it out equally. What happens to the gap in wealth?',
    a: ['It shrinks', 'It stays the same', 'It grows a little'], right: 2,
    run() { set({ hTax: 0.2, hW: 0, hRisk: 0.6, hGam: 2 }); },
    why: 'Surprised? Most people are. With a payment they can count on, people with little no longer need to save so hard for a rainy day, so the wealth gap edges up. But look at the spending gap: it shrinks. How people live got more equal, while what they own got less equal. Always ask which gap someone means.',
  },
  contagion: {
    q: 'One failure takes down 14 other banks here. Now make every bank keep a cushion of its own money half as thick again. How many fall?',
    a: ['Still about 14', 'About 5', 'None'], right: 1,
    run() { set({ bZ: 4, bC: 0.06, bF: 0.1 }); window.EMAPI.replayBank(); },
    why: 'Only 5 others fall this time. The cushion soaks up the loss before it can be passed on, so the chain breaks. The catch is that money kept as a cushion can’t be used in other ways, which is why banks and regulators argue about how thick it should be.',
  },
  debt: {
    q: 'This economy starts with debt worth 3.4 years of output and collapses after about 90 years. What if it started with 3.0 instead?',
    a: ['It collapses a bit later', 'It never collapses', 'It collapses sooner'], right: 1,
    run() { set({ kR: 0.03 }); window.EMAPI.launch(0.88, 3); },
    why: 'It settles down for good. The two starts look almost the same, yet one side of a tipping point fades to calm and the other grows until it breaks. That is why warnings about debt are hard to judge: things can look fine on both sides of the line.',
  },
  inflation: {
    q: 'Prices are rising too fast, so the central bank raises interest rates. What usually happens first?',
    a: ['Prices drop straight away', 'Spending slows and some people lose work', 'Everyone gets a pay rise'], right: 1,
    run() { EMAPI.bank(); },
    why: 'The autopilot is showing you. When oil prices jump it raises the rate. First the jobless dial creeps up, and only later do price rises calm down. The cost comes before the benefit, which makes it an unpopular job. Think you can do better? Take the controls.',
  },
  losses: { q: "Shares have grown by about 6% a year here. If you check them every single day, how often will you see a loss?", a: ["About 1 day in 10", "About 1 day in 4", "About half of all days"], right: 2, run() { EMAPI.losses(); },
    why: "Nearly half. Day to day, growth is tiny next to the random jumps, so good and bad days are almost even. And since a loss hurts about twice as much as a gain pleases, checking daily feels awful even while you get richer. Now press “Year” and “Decade”. The prices are the same." },
  tomorrow: { q: "Ninety out of 100 workers want to save for later. All they have to do is fill in one form. How many are saving two years on?", a: ["Almost all 90", "About 65", "Fewer than 50"], right: 2, run() { EMAPI.tomorrow(); },
    why: "Fewer than 50. Doing it today is a nuisance, and doing it tomorrow looks painless, so tomorrow keeps winning. Nobody decided not to save. Now press “In unless you opt out” and watch the same people, just as free to choose." },
  herd: { q: "Forty people pick a restaurant one by one. Each has a tip that is right 70% of the time, and can see where others went. How often does the crowd end up in the worse place?", a: ["Almost never", "About 1 night in 6", "About 1 night in 3"], right: 1, run() { EMAPI.herd(); },
    why: "About 1 night in 6. If the first two happen to have bad tips, the third sensibly trusts two people over one tip, and so does everyone after. Forty tips together would almost never be wrong, but the crowd only ever used the first few. Hide other people’s choices and see." },
  eggs: { q: "You move your $100 from one company to 20, all equally promising. What happens to your investment?", a: ["Same average growth, much less risk", "Less growth, less risk", "The risk disappears"], right: 0, run() { EMAPI.eggs(); },
    why: "Same average growth, and the wild swings almost halve. It’s the closest thing to a free lunch in economics. But drag on to 40 and hardly anything changes: the risk that hits every company at once stays with you." },
  galton: { q: "A share costs $100. Insurance pays you back if it ends the year lower. Suppose the share becomes twice as jumpy, up and down alike. What should the insurance cost?", a: ["The same, since ups and downs cancel", "About twice as much", "Half as much"], right: 1, run() { EMAPI.galton(); },
    why: "About twice as much. A bigger fall means a bigger payout, but a bigger rise costs the insurer nothing extra. So the ups don’t cancel the downs. Promises like this are called options, and what you are really buying is protection from jumpiness." },
  ruin: { q: "Heads, your money grows by half. Tails, you lose 40%. That is a gain on average. If 1,000 people play it 100 times, how many end up with less than they started with?", a: ["About 100", "About 500", "More than 800"], right: 2, run() { EMAPI.ruin(); },
    why: "More than 800. Win once and lose once, and $100 becomes $150, then $90. The average is held up by a few people with absurd luck. Now bet only a quarter each time: with the same coin, the person in the middle gets richer." },
  neighbours: { q: "Two groups are shuffled across a city. Everyone is happy as long as about a third of their neighbours are like them. After people move around, how alike are neighbours?", a: ["About a third alike", "About half alike", "About three quarters alike"], right: 2, run() { EMAPI.neighbours(); },
    why: "About three quarters. No one asked for that. But each person who leaves makes the street a bit less mixed, which pushes someone else over their limit. You can’t read what people want from the pattern they end up in." },
  cascade: { q: "Orders arrive one at a time, all the same size. What sets off the biggest avalanche?", a: ["An unusually big order", "Many orders at the same moment", "One ordinary order, like any other"], right: 2, run() { EMAPI.cascade(); },
    why: "One ordinary order. The network has loaded itself up until some firms are always one order from their limit. Usually they are far apart and nothing happens. Now and then they line up. Asking what was special about that last order misses the point." },
  yard: { q: "Two hundred people start with $100 and trade by fair coin flips, never risking more than a fifth of what the poorer one owns. What happens in the long run?", a: ["Everyone stays near $100", "Some get richer, some poorer, and it balances out", "A few people end up with nearly everything"], right: 2, run() { EMAPI.yard(); },
    why: "A few end up with nearly everything, though every single trade was fair. Losing a flip hurts you more when you have less, so early luck snowballs. Hand back even a tiny slice each round and it stops." },
  traffic: { q: "Four thousand people drive to work, and it takes each of them 65 minutes. A free shortcut opens that takes no time at all to cross. What happens to the average trip?", a: ["It gets quicker", "It stays at 65 minutes", "It gets slower"], right: 2, run() { EMAPI.traffic(); },
    why: "Slower: it climbs to 80 minutes. The shortcut is always at least as quick for you, so you take it, and so does everybody else, which clogs both narrow roads. Going back to the old route alone would take 85. Close the road again and everyone gets 15 minutes back. Then try a toll." },
  auction: { q: "Ten people guess what a jar of coins is worth. Their guesses are right on average, and each bids exactly what they guessed. How does the winner do?", a: ["Usually gets a bargain", "Breaks even on average", "Usually pays too much"], right: 2, run() { EMAPI.auction(); },
    why: "Usually pays too much, by about $31 on average for a $100 jar. Guesses are fair as a group, but the auction picks out the highest one. Add more bidders and it gets worse. Now let everyone bid about a quarter below their guess, and the curse is gone." },
  voting: { q: "Gold is the first choice of only 24% of voters. Blue has 40% and Red 35%. If they face each other one to one, who beats both of the others?", a: ["Blue", "Red", "Gold"], right: 2, run() { EMAPI.voting(); },
    why: "Gold. It stands in the middle, so nearly all of Red’s voters prefer it to Blue, and nearly all of Blue’s prefer it to Red. Few love it, but most prefer it. Now try the other two rules: the same votes elect Blue, then Red." },
  matching: { q: "The blues ask, each starting with their favourite. The reds say yes to the best offer so far, and can drop it for a better one. Which side ends up happier with its partners?", a: ["The blues, who ask", "The reds, who choose among offers", "Both the same"], right: 0, run() { EMAPI.matching(); },
    why: "The blues. It looks as if the reds hold the power, since they can turn people down. But blues work down from the top of their lists, while reds only ever see who turns up. Over 300 rounds, those who ask get number 2.7 on their list on average, and those who wait number 4.8." },
  lemons: { q: "A hundred owners would sell, and buyers would value every car 50% more than its owner does. But buyers can’t tell good from bad. How many cars get sold?", a: ["All 100, since everyone gains", "About half", "Almost none"], right: 2, run() { EMAPI.lemons(); },
    why: "Almost none. Buyers offer the price of an average car, so owners of the best ones leave. That drags the average down, so buyers offer less, and more owners leave. In the end two wrecks are left. Give some cars a check that buyers trust and those can be sold again." },
  smoke: { q: "Two ways to halve the smoke: charge $50 for every tonne, or order each factory to cut by half. How much more does the order cost in cleaning up?", a: ["The same, it’s the same smoke", "About a tenth more", "Nearly twice as much"], right: 2, run() { EMAPI.smoke(); },
    why: "Nearly twice as much: $2,525 a day against $1,330. With a price, the five factories that can clean up cheaply do it all, and nobody had to find out who they were. An order makes even the $96 factory cut by half. Press “Equal cuts for all” to compare." },
  lending: { q: "Someone pays $100 into a bank. The bank keeps back 10% of every deposit and lends the rest, and it always gets paid back in. How much money do people end up with?", a: ["$190", "$1,000", "It never stops growing"], right: 1, run() { EMAPI.lending(); },
    why: "$1,000. Each loan is a tenth smaller than the one before, so it slows down and stops. But look below the street: $900 of it is debt. Now let people keep some cash and see how fast the pile shrinks. Real banks are held back by other things, which you can read about below." },
  web: { q: "This network has 150 members, and popular ones attract the most links. The 20 busiest all fail at once. How many of the others can still reach each other?", a: ["Nearly all of them", "About two thirds", "Fewer than half"], right: 2, run() { EMAPI.web(); },
    why: "Fewer than half. The network grows again first, then its 20 busiest members go and it falls to pieces. Now grow a new one and knock out 20 at random. You will hardly notice, because most members have only a few links. The same design is strong against bad luck and weak against losing a hub." },
  chaos: {
    q: 'There is no news, no luck and no cheating here. Everyone just copies what earned more lately. Can the price still bubble and crash?',
    a: ['No, prices need a reason to move', 'Yes, again and again'], right: 1,
    run() { set({ xB: 3.62, xG: 1.2, xC: 1 }); },
    why: 'The market is now set to eager switching. Following the trend pays while the price rises, so nearly everyone does it, which pushes the price up more. Near the top, the researchers’ bets start paying, people switch over, and it collapses. The crowd is both the cause and the victim.',
  },
};
const N = Object.keys(LESSONS).length; let done = {}; try { done = JSON.parse(localStorage.getItem('em-done') || '{}'); } catch {}
const score = () => {
  const n = Object.keys(done).length, r = Object.values(done).filter(Boolean).length; if (!n) return;
  $('score').textContent = n < N ? `You have answered ${n} of ${N} and guessed ${r} right. Wrong guesses teach you more, so keep going.` : `You guessed ${r} of ${N} right. ${r > N * 0.7 ? 'You already think like an economist.' : 'These trip up most people. The ones you got wrong are the ones you’ll remember.'}`;
};
score();
document.querySelectorAll('.guess').forEach(box => {
  const k = box.dataset.l, L = LESSONS[k];
  box.innerHTML = `<h3>Guess first</h3><p>${L.q}</p><div class="opts">${L.a.map((t, i) => `<button id="q-${k}-${i}" data-i="${i}"><span>${t}</span></button>`).join('')}</div><p class="why" aria-live="polite">Pick one and the simulation will test it.</p>`;
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i;
    if (!(k in done)) done[k] = i === L.right; // the first guess is the one that counts
    box.dataset.done = 1;
    box.querySelectorAll('button').forEach((x, j) => { x.className = j === L.right ? 'right' : j === i ? 'wrong' : ''; x.querySelector('b')?.remove(); if (j === L.right || j === i) x.insertAdjacentHTML('beforeend', `<b>${j === L.right ? (i === j ? 'You got it' : 'This one') : 'Your guess'}</b>`); });
    box.querySelector('.why').textContent = L.why; L.run();
    score(); try { localStorage.setItem('em-done', JSON.stringify(done)); } catch {} EMAPI.mark?.();
  });
});

/* Headline test: put the ideas to work on something new */
const NEWS = [
  ['City freezes rents. Queues for flats double.', ['Price ceilings cause shortages', 'Comparative advantage', 'A bubble'], 0, 'The low price makes more people want a flat and fewer owners offer one.'],
  ['Star surgeon hires a typist, though she types faster than he does', ['Contagion', 'Opportunity cost', 'Inflation'], 1, 'An hour she spends typing costs an operation. An hour of his costs far less.'],
  ['Village wells run dry as every farm digs deeper', ['Tragedy of the commons', 'Trend following', 'Agglomeration'], 0, 'The water belongs to everyone, so nobody gains by saving it alone.'],
  ['Small lender fails. Five others halt withdrawals by Friday.', ['A price ceiling', 'Specialisation', 'Contagion'], 2, 'They had lent to it, or feared that others had.'],
  ['Trading cards up 400% this year. “They can only go up,” say buyers.', ['Equilibrium', 'A bubble', 'An institution'], 1, 'The reason to buy is that others are buying. The cards themselves haven’t changed.'],
  ['Third games studio opens on the same street, despite record rents', ['Agglomeration', 'A shortage', 'Tragedy of the commons'], 0, 'The staff, suppliers and ideas are already there, and that is worth the rent.'],
  ['Unions ask for 8%, “because prices will rise 8% anyway”', ['Reputation', 'Comparative advantage', 'Inflation expectations'], 2, 'If everyone acts on the forecast, they help make it come true.'],
  ['Site for used bikes adds seller ratings. Sales triple.', ['Trust and reputation', 'Too big to fail', 'The Gini'], 0, 'Ratings make cheating costly, so strangers dare to deal.'],
  ['Two pharmacies share one corner. The far side of town has none.', ['Inflation', 'Rivals drift together', 'A bubble'], 1, 'Neither wants to leave the busy middle to the other, so the edges go without.'],
  ['New staff now join the pension plan unless they say no. Membership jumps from half to 90%.', ['Defaults and putting things off', 'A price ceiling', 'Tragedy of the commons'], 0, 'Nobody’s choices were limited. The nuisance of acting just moved to the other side.'],
  ['One late shipment of tiny chips halts forty car factories', ['Opportunity cost', 'An avalanche in a tight network', 'Loss aversion'], 1, 'With no slack anywhere, an ordinary delay can run through the whole network.'],
  ['Trader who doubled his money nine times loses it all on the tenth', ['Betting too much of what you have', 'Comparative advantage', 'Inflation expectations'], 0, 'A bet can be good on average and still wipe out anyone who stakes everything each time.'],
  ['City closes a busy street. Morning drives get faster.', ['A shortage', 'More choice can slow everyone', 'Compound growth'], 1, 'Each driver took the street because it was quickest for them. Together they clogged the roads around it.'],
  ['Airwave auction ends. Shares in the winning company fall by the afternoon.', ['Winner’s curse', 'Contagion', 'A price ceiling'], 0, 'Investors suspect that the highest bidder was the most hopeful one.'],
  ['Mayor elected with 31% after two similar rivals split the vote', ['Loss aversion', 'The rule picks the winner', 'Agglomeration'], 1, 'With a second round, or a head-to-head count, one of the rivals might have won.'],
  ['Health insurer raises prices. Its healthiest customers leave, so it raises them again.', ['Adverse selection', 'Trend following', 'Specialisation'], 0, 'The people who stay cost more than the average, so the average keeps climbing.'],
  ['New charge on dumping waste. Three plants cut theirs to zero, the rest pay up.', ['Tragedy of the commons', 'A price on harm', 'Defaults and putting things off'], 1, 'Those who can stop cheaply do. Nobody had to work out which ones those were.'],
  ['Hospitals and new doctors both submit ranked lists. Few matches fall apart.', ['A stable matching', 'Rivals drift together', 'Inflation expectations'], 0, 'No doctor and hospital would both rather have each other than the match they got.'],
  ['Storm shuts one airport. Flights are late on four continents.', ['A price ceiling', 'Opportunity cost', 'A network that leans on its hubs'], 2, 'So many routes pass through that one place that losing it hits nearly all of them.'],
  ['Banks lend freely again. Money in accounts rises, and so does what households owe.', ['Money and debt grow together', 'Loss aversion', 'A stable matching'], 0, 'A loan puts new money in someone’s account and a new debt beside it.'],
  ['Factory output grew just 2% a year. In 35 years it has doubled.', ['Compound growth', 'Opportunity cost', 'Contagion'], 0, 'Seventy divided by 2 is 35. Small rates add up on top of each other.'],
];
let at = 0, hits = 0; const nb = $('nBox');
const ask = () => {
  if (at >= NEWS.length) { nb.innerHTML = `<div class="hl">${hits} of ${NEWS.length} right</div><p>${hits > 14 ? 'You can read a business page and see what is underneath. That is most of what a first economics course is for.' : 'Go back to the lessons behind the ones you missed, then try again.'}</p><div><button id="nAgain">Try again</button></div>`; $('nAgain').onclick = () => { at = hits = 0; ask(); }; return; }
  const [head, opts] = NEWS[at]; nb.innerHTML = `<div class="hl">${head}</div><div class="row">${opts.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div><p class="why">Headline ${at + 1} of ${NEWS.length}</p>`;
};
nb.addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b) return; const [, , right, why] = NEWS[at], i = +b.dataset.i; hits += i === right;
  nb.querySelectorAll('button').forEach((x, j) => { x.disabled = true; x.className = j === right ? 'right' : j === i ? 'wrong' : ''; });
  nb.querySelector('.why').textContent = (i === right ? 'Yes. ' : 'Not quite. ') + why; nb.insertAdjacentHTML('beforeend', `<div><button id="nNext" class="go">${at + 1 < NEWS.length ? 'Next headline' : 'See my score'}</button></div>`); $('nNext').onclick = () => { at++; ask(); };
});
ask();
}
