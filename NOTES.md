# Notes · the meters in `src/scratch`

*Go in to learn React. Go out with numbers not adding up.*

This began as a question about a word in Held-Thing's documentation and grew into nine
measurement columns. It lives in its own directory: the app being measured sits in `src/`
together with its own tests, and all the meters sit in `src/scratch/`. Nothing is committed
yet.

**This is a two-person document.** It was written by Sloth and Qoder together, in turns: he
asked the questions, read the words, and decided what would be measured; I built the meters
and wrote down what they said. None of the columns exists without the other. Nothing here is
published, shared, or moved without the two of us deciding it together.

Run: `npx vitest run` (the meters, 34 tests) · `npx vitest run src/scratch` ·
`node src/scratch/membership.mjs` · `node src/scratch/browser/measure.mjs --throttle=6` (also `--dev`)
Environment: React 19, jsdom, 8 things (from column 8: 500), one click at a time.

## What the results mean, plainly

Seven statements. Each rests on a **count**, not on a millisecond — the ms column throughout
these notes is our own noise; see *The floor is the meter*.

1. **The reducer was never the cost.** Passing `dispatch` instead of a callback changed the
   number of renders by zero. That entire question was about *authority*, not about time.
2. **What decides whether a component runs again is whether its props are the same object as
   last time** — not whether anything visible changed. Identity, not content.
3. **So the cost follows the props, not the data.** A Set passed to 500 cards changes identity
   for all 500 when a single heart is toggled. A precomputed boolean per card changes for one.
   Coarseness beat caching every time.
4. **A card does not stop rendering until something above it stops.** Memo on the cards alone
   gave one rendered card but still 500 created elements and 500 prop comparisons. It was only
   memo on the *list* (column 9) that turned an unrelated click into literally zero.
5. **Array versus Set was an axis with no load on it.** Two columns of my own initiative, no
   effect to show.
6. **All nine columns are equally green.** None of the behaviour tests distinguishes a click that
   renders once from one that renders 4,000.
7. **The clock was lying.** A click that does nothing in React at all cost ~40 ms, and 2,000
   nodes were faster than 1.

The line under all seven: **the cost is real, it is decided entirely by prop identity, it is
exactly countable, and it is invisible to everything between the documentation and CI.** The
remedy itself is boring and three lines long. That is the whole finding.

## Prior folklore

None of this claims the mechanism was unknown. react.dev's own `memo` reference says a parent
passing a new function re-renders the child; a shelf of blog posts covers memo failing on
inline callbacks and object identity ("Fixing memoization-breaking re-renders in React", "The
Uphill Battle of Memoization"), and the same identity rule is why mutating state in place
breaks updates. That is folklore, and it is old.

What the search did not find in that folklore: the counting. A count per interaction put in a
table, a suite staying green while the count moves from 0 to 500, a budget that fails when it
moves, the two-sided coin (a new object costs; the same object mutated lies). Prior art for
"memo is brittle" is abundant; prior art for "count it and hold the promise to the count" we
did not find. This repo is that missing measurement, not a new bug.

## What the numbers are

**render calls** = the sum of how many times each component in the tree rendered during one
click (App, Layout, Header, Footer, Filter, Things, Card, LoanList, Button, StatusBadge).
**card bodies** = how many of the 8 card bodies actually rendered.

Counters placed ABOVE a `memo` measure that the element was *created*, not that the component
*rendered* — they hit the ceiling every time and lie. The card body is therefore measured
through StatusBadge, the card's first child, instead of wrapping a counter around ThingKort.

## Result

| click | baseline | useCallback `[favorites]` | useCallback `[]` | dispatch variant | dispatch + Sets |
|---|---|---|---|---|---|
| More days — calls | 45 | 13 | 13 | 13 | 13 |
| More days — card bodies | 8 | 0 | 0 | 0 | 0 |
| Favorite: Pyramid — calls | 45 | 37 | 16 | 16 | 16 |
| Favorite: Pyramid — card bodies | 8 | 8 | 1 | 1 | 1 |

Baseline: 45 renders and all 8 cards, every time, for three wholly different clicks. Plain
`memo` without further measures saves nothing — both callbacks are created anew on every
render, so the comparison always fails on that prop.

## What is not in the table

**Identity measured itself.** In the dispatch variant every forwarded function was tested
against its previous value. `dispatchNew` and `setterNew` never appeared. React's own
`dispatch` and `setFavorites` are stable *by construction*, so `memo` holds without anyone
having to maintain a dependency list. The useCallback column gets the same numbers only as
long as someone writes the right deps — and keeps writing the right deps.

**The authority widened.** `onBorrow(thing)` was a request. `dispatch` is the whole protocol:
the card can send `clear` and empty the loan list, and `setFavorites` accepts any `number[]`,
not just "toggle this id". Stable identity and a narrow interface came apart here. The original
solution has the narrow interface and lost the identity.

**The coupling moved.** `ThingKortVariant` imports `LoanAction` and builds `{ type: "add", thing }`
itself. The action names spread outward from the reducer to every component that reaches it.
That is the direction the word *propagating* points; the documentation says "encapsulated"
and "centralised", which is true of the reducer but does not describe what happens outside it.

**The Set column touched no renders at all.** The props to the cards were byte-identical to
the array column's (the test asserts the string), and 13/16 stood still. `memo` never sees
the membership test — it happens *before* the prop exists. Measured on its own terms, the Set
loses at this size: the array does 8 comparisons for `loanedIds` because the sweep stops at
the list's own length (1), not at the number of cards. The Set does 16 lookups — one per card
per prop, always — plus two allocations and the insertions.

## The price, from `membership.mjs`

Median of 5 warmed batches. Below ~100 ns is noise, and the first row of every suite is worst.

| | sweep | has, Set already exists | build + has every render |
|---|---|---|---|
| 200 cards × 1 id | **750** | 1060 | 1000 |
| 200 × 5 | 1386 | **1349** | 1256 |
| 200 × 20 | 3535 | **1007** | 1512 |
| 200 × 500 | 19211 | **1161** | 11120 |
| 8 × 500 | 447 | **52** | 9908 |

At 200 cards the Set starts winning at about 5 ids and up. But *8 × 500* is the point: building
the Set again on every render loses to the bare sweep by 22×, because the build is `O(list)`
and there are only 8 lookups to justify it. A Set is not a data structure you swap into
`Things`. It pays only if it **survives the render** — in state, or a `useMemo` with the right
deps. That condition is not visible from inside the component that uses it.

## Sixth column: the Set is passed down (`setDeep/`)

The card receives `favorites: Set<number>` and `loaned: Set<number>` instead of two booleans,
and does the lookups itself. Three memo stages, the same two clicks, `cardRenders` as the
measure:

| stage | More days | Favorite: Pyramid | inserted elements (days / favorite) |
|---|---|---|---|
| `new` — the Set is built every render | 8 | 8 | 1 / 2 |
| `memo` — `useMemo` on props | 8 | 8 | 1 / 2 |
| `chain` — App memoises the array above as well | 8 | 8 | 1 / 1 |

All three are equally bad, and equally bad on their own: **8 cards, every click**. `memo` skips
zero. Stages one and two do not differ at all; stage three is worth noting on its own:
`chain` does lower the build (from 2 inserts to 1) — the memoised work becomes genuinely
smaller — but the renders stay at 8. Saved computation, no gain in drawing.

The reason is coarseness, not memoization. A `Set` is *one* object that all eight cards share.
When something in it changes, the object is replaced and all eight prop identities change,
including for the seven cards where nothing visible changed. The boolean column was better only
because the prop was *per card*: `favorite={true|false}` changes for one card only, so memo
holds for the other seven.

That is the real answer to the last open point: the further out a raw state object is passed,
the coarser its identity, and `memo` cannot be finer-grained than the props it compares.
Passing the *value* down beats passing the *source* down, even when the source is optimally
cached.

## Seventh column: the Set lives in state (`setNative/`)

The boolean column built the Set in the list on every render. Here the `Set` lives in state
instead: `useState<Set<number>>` for favorites, and a reducer wrapper carrying
`{ loans, loaned: Set<number> }` that builds the set at the **write**, with the same
reference check the reducer already did (`if (loans === state.loans) return state`).

Three clicks, not two. The third is the key: a filter change that touches neither favorites
nor loans at all. `card` = the number of card bodies that rendered.

| column | More days | Favorite: Pyramid | **Only available** | build at render | build at write |
|---|---|---|---|---|---|
| 5 — booleans, array sweep | 0 | 1 | 0 | 0 | 0 |
| 6 — derived Set, unbroken memo chain | 8 | 8 | 0 | 1 | 0 |
| 6b — derived Set, chain broken at the top | 8 | 8 | **6** | 1–2 | 0 |
| 7 — the Set lives in state | 8 | 8 | 0 | **0** | 1 |

The answer to the open point: yes, the Set in state takes **all** of the build off the render,
and it is **immune** to the broken chain. Row 6b is the single most expensive finding in the
whole exercise — six cards were re-rendered by a click that changed nothing the cards show.
The cost arose three levels up, in an array rebuilt on every render, and landed on a click
nobody optimized for.

But row 7 still reads 8 and 8. Moving the Set changes **when** it is built, not **how many
cards share its identity**. Only the boolean column touches the coarseness itself, and it does
so without having any Set at all.

The sum of columns 6, 6b and 7: the Set may live in the list, in a `useMemo`, in App, or in
state. The renders are 8 every time, except when the Set is not passed at all.

## Eighth column: 500 things, 50 favorites (`scale/`)

The same columns, but with 500 things and 50 favorites from the start. 8 clicks per
interaction (16 for the filter), time per click. `card` = card bodies that rendered per click.

| column | More days | Favorite | Only available | comparisons/lookups per render |
|---|---|---|---|---|
| 1 — plain, no memo values | 500 · **96 ms** | 500 · 86 ms | 464 · 97 ms | — |
| 5 — booleans, array sweep | 0 · 57 ms | 1 · 58 ms | 36 · 65 ms | 24,275 comparisons |
| 5b — booleans, Set per render | 0 · 57 ms | 1 · 47 ms | 36 · 64 ms | 1,000 lookups + 51 inserts |
| 6b — Set as prop, broken chain | 500 · 84 ms | 500 · 85 ms | 464 · 94 ms | 1,000 lookups |
| 7 — the Set lives in state | 500 · 89 ms | 500 · 87 ms | 36 · **65 ms** | 1,000 lookups |

**The floor is the list, not the cards.** Columns 5 and 5b render zero or one card per click
and still cost 47–58 ms against a baseline of 86–96. What remains is not the cards: `Things`
renders eight times, creates 500 elements each time, and React shallow-compares 500 props.
`memo` saved 40 ms of 96; the last 50 ms sit in walking the list at all, and none of the
columns touches that.

**Set versus sweep is not the bottleneck.** 24,275 element comparisons per render (column 5)
against 1,000 lookups plus 51 inserts (column 5b) gives **the same time**, 57 against 57 and
58 against 47 — within noise. The entire data-structure discussion, which occupied two
columns, turned out to stand on an axis that carries nothing. It was the sweep one thought
one was optimizing; it is the element walk one actually pays for.

**Set as prop is as expensive as no memo at all.** 500 cards, 84–94 ms, against a baseline of
96 ms. The coarseness columns 6 and 7 pointed at is not an abstraction: here it is 40 ms per
click.

**Column 7 pays where it promised.** Only-available rows: 36 cards and 65 ms against 6b's 464
and 94. Nothing wrote, so the Set held its identity, and memo held. That is the only gain
column 7 gives over column 6, and it exists exactly in renders that *were not* caused by the
data it caches.

## Ninth column: the list is memoised (`listMemo/`)

Columns 1–8 optimized the *card*. The ninth optimizes the *list*: `memo` around `Things`, the
cards receive only values and **one** stable function, the Sets live in state, the visible
array is parked in a `useMemo`, and `toggle` is a `useCallback([], ...)` with a functional
updater.

Added the fourth click to make: **Untouched** — a button whose only state no thing listens
to. That is the floor test, and it is also why the column exists.

One measurement detail first, because it applies retroactively: the counter for the list must
sit **under** `memo`. Wrapping it on the outside (via `vi.mock`) replaces the memo object
with a plain function, and then it never holds — the column would have shown one render per
click and that would have been a lie. `countUnderMemo` lifts the lid, counts inside the
component, and puts the lid back.

500 things, 8 clicks per interaction, same run as the controls below:

| click | list renders per click | card bodies per click | ms/click |
|---|---|---|---|
| Untouched (tick) | **0** | **0** | 58.5 |
| More days | 1 | 0 | 55.8 |
| Favorite | 1 | **1** | 55.5 |
| Only available + clear | 1 | 36 | 61.9 |

Compared with column 7, the best until then: the ninth is the first column where the tick
click renders **zero**. Columns 6, 6b and 7 re-rendered the whole list on *More days*, a click
that changes not a single card, and column 5 rendered zero cards but still created 500
elements. Here nothing is created at all: memo holds between App and the list, so neither
booleans, nor elements, nor bodies move.

**My own thesis from column 4 did not hold.** There I wrote that stable identity and a narrow
interface come apart — that the card must receive `setFavorites` or `dispatch` for the prop to
be stable, and that the authority therefore widens. The ninth contradicts it: a `useCallback`
with empty deps and a functional updater gives a `toggle(id)` that is stable *forever* and can
do one thing only. Column 4 was right about what happened and wrong to call it a condition.
It was a choice I made, not a limitation in React.

## The floor is the meter

Column 8 ended on the claim that *"the last 50 ms sit in walking the list at all"*. That claim
is false, and the ninth column is what shows it. The same timing, but on a tree that does
**nothing**:

| | `user.click` | raw `dispatchEvent` in `act` |
|---|---|---|
| 1 button, no handler | 39.4 | 0.10 |
| 500 buttons | 44.5 | 0.19 |
| 2000 buttons | 26.6 | 0.04 |

Four batches against the same 500-button page, with no work between them: **34.8, 39.9, 41.2,
43.9** — a spread of 9.1 ms that only grows.

So the click costs 25–45 ms **before** the application has done anything at all, the constant
has no relation to the size of the DOM (2,000 buttons are *faster* than 1), and measuring the
same thing again is 9 ms away from the previous value. A raw event in `act` costs 0.1 ms — the
whole constant is the test library, not the browser and not React.

What that means is that the ms column throughout all nine columns must be read as *differences
against a constant of ~40 ms with ±9 ms*: K1 72 against K9 56 is real (4,000 card bodies
against none), but "the list costs 50 ms in itself" was a reading of noise. The floor in
column 8 was not the list. It was `userEvent`.

## The budget guard (`renderBudget.test.tsx`)

The numbers above became a condition: `untouchedList: 0`, `untouchedCards: 0`, `daysCards: 2`,
`favoriteCards: 2`, `filterCards: 60`. Column 9 holds. The same file *deliberately* asserts that
column 6b does **not** (464 card bodies on a filter click), so the breach is written down and
fails as a test if anyone ever fixes the coarseness and forgets to update the number.

The guard never measures time. It counts renders, because that is the only measure a constant
cannot lie about. Two `it` run in 1.3 s.

## Why the tests were green

The 131 behaviour tests were true the whole time — the suite is gone from this repo now, removed
with the rest of the exercise scaffold, but it was the yardstick while the columns were
measured. It was also where the inspection started: the suite stayed green through every
column, and the question that made us look was why. *The tests were green for a reason*, and
a suite that cannot tell a click that renders once from one that renders 4,000 is not measuring
the thing that costs.

None of the nine columns breaks a single behaviour test, and none *needs* to: the card shows the right emoji, the right price, the right
heart, the right loan list — in all nine. The suite asserts **the outcome in the DOM**, and the
outcome is identical. Cost is not an outcome.

So green was a precondition for measuring, not proof that nothing is costly. There are two
floors in this exercise, and the second is the uncomfortable one: **a click that does nothing
costs ~40 ms in the tool, and a click that re-renders 500 cards adds ~30 ms.** The signal is
smaller than the constant. Nothing in React's reporting — no warning, no `Profiler` output
anyone reads, no failing test — distinguishes column 1 from column 9 other than someone
counting by hand.

The words in the documentation are *testable*, *clearly structured*, *scalable*. The first two
have measures people use: tests and modules. The third has a measure — renders per
interaction — that no one in the chain is forced to look at. The promise is therefore made
without the measure existing, and that dissonance is what the exercise stands on. That is also
what *propagating* means, in this sense: the cost follows **props**, not content. An identity
that changes in App spreads downward through every memo stage, all the way to elements that
are never rendered.

The guard is therefore called a *render budget*, and it counts renders instead of measuring
time, because time is the measure that cannot be brought into CI without the constant eating
the difference.

## What carries outside jsdom

After the objection that the environment point does not acquit React: the decisive thing is
the difference between the *count* and the *weight*.

- **The counts carry over.** The memo comparison, the element creation, the prop sweep and the
  card body are the same React code in a browser. 0 against 4,000 renders per click is true in
  any environment, because it only says how many times a function was called.
- **The ordering carries over.** Memo on the list before memo on the card before no memo.
  Finished values as props before a shared collection as props. Sweep before a Set built per
  render. The three rankings are structural and do not hang on jsdom.
- **The magnitudes do not carry over.** jsdom has no style calculation, no layout, no paint —
  the parts a browser actually pays for, and which make a re-rendered card *more* expensive
  than our number, not cheaper. The same the other way: jsdom makes element creation
  expensive, so our 500 elements are inflated against a browser. Which weighs more has not
  been measured.
- **The constant of ~40 ms is ours alone.** It lives in `userEvent`, 0.1 ms in a raw
  dispatched event, and says nothing about the browser or about React.
- **The server has a third profile.** With SSR/RSC there is no DOM at all: memo saves cycles
  in the process that renders, and nothing of what makes the card expensive in a browser is
  there.

So: what we said about the *structure* holds outside jsdom. What we said about the *weight* is
on probation until someone runs the guard in a browser.
**Follow-up, same evening:** run in real Chrome. The counts were exactly the same, the ranking
the same, but the magnitudes were worse than jsdom claimed — see *Ninth column in real Chrome*.

## Why one stops looking

Sloth's claim, which is sharper than mine and worth writing down correctly: it is **not** that
React has hidden bugs in the code. It is that the wording of the documentation works as a stop
sign for attention. *testable*, *clearly structured*, *scalable*, *just add memo* — sentences
that say the property exists and the solution is known. A reader who trusts provenance stops
looking where provenance says the matter is settled.

A model stops even earlier, for the simple reason that provenance is *the only* reason it has
to trust. The same sentence that ends a human's investigation ends a model's, twice as fast.
That is the hole: not hidden in the code, but placed in the text everyone reads first.

The exercise is itself proof, and it stands in the wrong column. I stopped three times in
exactly that way: *memo solves it* (columns 2–3, where memo saved nothing), *useCallback is the
price you pay for a stable prop* (column 4, where column 9 showed it was a choice I made), *the
list is the floor* (column 8, where the meter was the floor). None of the three stops could be
seen from inside. It took a count nobody had asked for, and three refutations of myself.

The cost of the hole existing is real whether it is design or carelessness, and that
distribution is not ours to decide. What we can decide is whether we look.

## Ninth column in real Chrome

`node src/scratch/browser/measure.mjs [--dev] [--throttle=6]` — esbuild bundle, its own http
server, CDP against an installed Chrome. No new dependencies.

The meter had two more bugs, and both were mine. The first was the `userEvent` constant above.
The second appeared only here: `performance.now()` **around** `click()` measures nothing at
all, because React 19 spins the work up in a microtask after the event. The first browser run
reported 0.1 ms for a click that rendered 500 cards. The timing therefore lives in the
browser's own ledger, per interaction: `ScriptDuration`, `LayoutDuration`,
`RecalcStyleDuration`.

**The counts are identical to jsdom, column for column.** *More days*: K1 500 card bodies,
K5 0, K6b 500, K7 500, K9 0. K9 untouched: no renders at all. Not a single number shifted
between the environments — that is the proof of the claim above, not a hope.

Script ms per click, production React:

| step | K1 | K5 | K6b | K7 | K9 |
|---|---|---|---|---|---|
| no click at all, unthrottled | 0.08 | 0.06 | 0.04 | 0.04 | 0.04 |
| More days, unthrottled | 5.3 | 1.1 | 4.0 | 3.4 | **0.5** |
| Favorite, unthrottled | 4.1 | 0.9 | 3.8 | 3.7 | **0.6** |
| Only available, unthrottled | 4.9 | 2.1 | 4.5 | 1.5 | 1.6 |
| no click at all, 6× throttle | 0.49 | 0.32 | 0.41 | 0.35 | 0.35 |
| More days, 6× | 39.7 | 6.6 | 33.4 | 27.8 | **4.1** |
| Favorite, 6× | 31.8 | 6.4 | 31.1 | 29.0 | **3.9** |
| Only available, 6× | 39.9 | 14.0 | 39.5 | 11.5 | 11.2 |

The same columns in development React, 6× throttle: *More days* 711 / 63 / 740 / 877 / **64** ms.

**The floor is real, and it is not the list.** A click that does nothing in React costs
0.04–0.5 ms in a browser. In jsdom I read the same click as 33–40 ms. Our constant was
therefore **two to three orders of magnitude too large** for what it was supposed to contain,
and that was what I called the cost of the list.

**The weight was worse than jsdom claimed, not better.** The difference between K1 and K9 is
8–10× in the browser. In jsdom it looked like 96 against 57, i.e. 1.7×. The consequence lies
in the direction of the error: the noise in the meter works in favour of the bad structure. A
jsdom comparison that says "hardly any difference" can be a tenfold difference on a phone.

**The ranking carried over, exactly.** Memo on the list before memo on the cards before no
memo, and Set as prop (K6b 33.4) nearly on par with no memo at all (K1 39.7). Column 8's most
important conclusion stands, then, but for the right reason: it rested on the counts, not on
the ms.

**Paint does not exist in jsdom.** *Only available* costs 15–21 ms of layout in **every**
column, including those that render only 36 cards, plus 3–4 ms of style. That is DOM churn
when 464 rows are swapped for 500, not React. It is the only cost in this exercise that no
counter in any test environment can see.

**Two runs, and one fixed path.** The first round served index.css from the wrong directory, so
the grid and card styles from `src/index.css` never made it into Chrome; after the fix the
layout column sat a few ms higher. Between runs the ms vary ±30 % (K9 untouched 1.8–2.0, 6b
memo untouched 33.8–44.8). The numbers in the tables are one run each; the ordering and the
ratios are what carry meaning, as always with time.

**Zero renders is not zero milliseconds.** K9's untouched click is barely 2 ms (6× throttle)
without the list rendering once: the rest of the tree — Layout, Filter, Card, LoanList —
re-renders anyway, and the button's own label changes. The browser run counted only the list
and the card body, so that row shows the tree's remaining work without measuring its renders.

**The development build is a magnifying glass, not a witness.** 711 against 40 ms for the same
click, because `jsx-dev-runtime` stamps `__source` on every element created, and 500 elements
per click become 500 allocations with source info. Whoever tries "React is slow" in dev mode
sees a true effect of a faulty structure, ruined by the tool — and whoever measures in prod
sees it almost vanished.

## The 6b probe: a click nobody listens to

The question left open after column 9: was the zero because the Set *lives in state*, or
because the list was memoised? 6b derives the Set from props, and that is where the chain
broke already in column 6. The same Untouched button was put into AppDeep (new / memo /
chain) and into AppArrays (K5). 500 things, one loan first, then one tick.
`renderCountTick.test.tsx` in jsdom, then the same in Chrome.

jsdom, counted per click:

| column | Things renders | card bodies | has-calls | sweeps |
|---|---|---|---|---|
| K9 memo-list | 0 | 0 | 0 | 0 |
| K5 booleans | 1 | 0 | — | 24,275 |
| K6b new | 1 | **500** | 1,000 | — |
| K6b memo | 1 | **500** | 1,000 | — |
| K6b chain | 1 | 0 | 0 | 0 |

Chrome, 6× throttle, script ms per click (reference: the same column's *More days*):

| column | untouched | More days |
|---|---|---|
| K5 booleans | 6.3 | 5.8 |
| K6b memo | **32.6** | 30.0 |
| K6b chain | 4.0 | 30.6 |
| K9 memo-list | **1.9** | 3.1 |

What it says:

1. **What decided it was not where the Set lives, but whether any link in the chain sends a new
   object.** K6b chain has no Set in state at all — only an array that stays stable all the way
   down — and untouched renders 0 card bodies. Column 9 came first, but 6b chain shows that the
   statement "the Set in state" was too narrow.
2. **The broken link turns a tick into a full re-render.** 6b memo: 500 card bodies and
   32.6 ms, on par with a real click (30.0). A click on Untouched that changes nothing at all
   re-renders the whole list. An invisible `loans.map(...)` in the middle of `content()` made a
   whole column lose its memoisation, even though the card was memoised and `useMemo` sat in
   the right place.
3. **K5 and 6b chain stand in the same place: the list renders, the cards do not.** 6.3 and
   4.0 against 1.9. The difference is that `Things` still re-renders — 500 elements are
   created, and in K5 24,275 comparisons are made — while K9's memo stops at the list's door.
   Memoising the list is worth about 2–4 ms throttled, on top of what the cards cost.
4. **The rest of the tree costs about 2 ms.** K9 untouched: Things 0, cardRenders 0, script
   1.9 ms. The browser counters showed Layout 1, Header 1, Filter 1, Button 5, LoanList 1,
   Card 2, Footer 1 per click, and one layout pass (0.68 ms) for the button's own label
   changing. That is the floor for "everything but the list" in this app — neither our budget
   nor any column has tried to remove it.

## Tenth column: the mutation twin

Sloth's objection got its measurement. `src/scratch/mutate/AppMut.tsx` is column 9 line for
line, the same list component and the same cards, with a single change: `toggle` does not copy
the Set, it writes into it. `setFavorites((previous) => { if (previous.has(id)) previous.delete(id);
else previous.add(id); return previous; })` — the same reference back.

`renderMut.test.tsx`, 8 things, the same click on *Favorite: Pyramid* in both columns:

| | after the click | heart | header |
|---|---|---|---|
| column 9, new Set | App 1, list 1, **1 card body** | ♥ | Favorites: 1 |
| column 10, same Set | App 1 (discarded), **0 card bodies** | ♡ | Favorites: 0 |

And then, after one press on *Untouched*:

| | App | list | card bodies | heart | header |
|---|---|---|---|---|---|
| column 9 | 1 | 0 | 0 | ♥ | Favorites: 1 |
| column 10 | 1 | **0** | **0** | **♡** | **Favorites: 1** |

This is how it goes: the click on the heart in column 10 makes React call App once, but the
result is discarded — same reference, no commit — so the header stays at 0 and the heart at ♡.
Then Untouched is pressed. App re-renders, and the header reads the mutated Set's size:
**Favorites: 1**. But `ThingsMinne` never re-renders, because `favorites` is the same object as
last time, so the heart stays **♡**. The screen contradicts itself, and no counter shows
anything wrong: zero card bodies, zero list renders — the cheapest, quietest and most wrong
run in the whole exercise.

It is the same coin from the other side. `memo` compares identity. Building a new Set is what
made column 9 work; writing into the old one is what makes the identical column lie. And that
is why the rule in *What the results mean* is not a performance rule: identity is the only
thing `memo` sees, and whoever mutates a prop takes away the memo's only witness.

## Unconfirmed

- The boolean column built the Set in the list on every render. With the Set in state that
  build disappeared (measured above), but then `setFavorites` has to keep two representations
  in sync — and the price of that synchronisation, for a list that grows, is not measured.
- The 50 ms floor in columns 5 and 5b is not explained down to the last digit. The next lever
  is not the card: it is making `Things` render itself less (`memo` on the list, `useMemo` on
  the children, or virtualising). Not tried.
  **Follow-up, same evening (column 9):** memo on the list is tried and it zeroed the tick
  click. But the floor was mis-explained from the start — the ~50 ms was `userEvent`, not the
  element walk (see *The floor is the meter*). Left: virtualisation, and what the guard says in
  a real browser.
- Everything here is jsdom. 96 ms in jsdom is not 96 ms in a browser; the *relations* between
  the columns are what should be read, not the ms numbers in any absolute sense.
- Column 9 measures only the favorite path that already had the Set in state. The tick probe
  is therefore not run against a column that derives the Set in the list, and that is exactly
  where the chain broke in 6b. A tick button on that column is the next measurement, not the
  previous one.
  **Follow-up, same evening:** run. 6b memo renders 500 cards on a tick (32.6 ms throttled),
  6b chain and K5 render 0 cards but the list, K9 nothing. See *The 6b probe*.
- The budget is set after what column 9 achieved, with headroom upward. Headroom downward — a
  list that officially needs one card and still renders two — is not justified by any
  measurement.
- Sloth's objection, not measured: the same unsupervised forwarding is also where **mutation**
  can hide. All nine columns build new objects on every write (new Sets, new arrays) and never
  mutate an object someone else holds. A single `set.add` or `push` on a shared object would
  keep the identity — and then `memo` holds while the content has changed: a wrong picture
  instead of an expensive render. It is the same coin from the other side, and nothing here
  had tried it.
  **Followed up, same evening:** tried for the mutated Set in jsdom (8 things). The heart stays
  ♡ while the header says *Favorites: 1*. See *Tenth column*. Left: the same in Chrome, and for
  arrays and objects.
