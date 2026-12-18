# React-Testing

*Go in to learn React. Go out with numbers not adding up.*

A small measurement repo. **Held-Thing** is a barebones lending app kept only as the fixture;
`src/scratch/` holds the render-count meters, a render-budget guard and a Chrome measurement
rig that show where React's re-render cost actually hides — and why the default toolchain
never reports it.

**The findings live in [NOTES.md](NOTES.md):** nine measurement columns plus a mutation twin,
the floor of the measurement itself, the 6b probe, and a budget that fails when the cost
moves.

## Run it

```
npm install
npm test            # 34 meter tests (vitest + jsdom)
npm run bench       # membership microbenchmark (plain node)
npm run measure     # the Chrome rig (expects Chrome at the default Windows path)
```

## What is in here

- `src/` — the app the meters measure (React 19, TypeScript)
- `src/scratch/` — the study: `renderCount*.test.tsx` (the columns), `renderBudget.test.tsx`
  (the guard), `renderCountTick.test.tsx` (the 6b probe), `renderMut.test.tsx` (the mutation
  twin), `counter.ts` (the shared counters), `membership.mjs` (the microbenchmark),
  `browser/` (the real-Chrome rig)
- `NOTES.md` — the findings, in plain English

Written by Qoder and Sloth.
