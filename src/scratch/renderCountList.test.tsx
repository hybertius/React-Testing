// Column 9: the list is memoised, the cards only get values and a steady function.
// The floor probe is the click that touches nothing: tick. Column 5 runs alongside as a comparison,
// in the same file and the same run, so the ms numbers can be read against each other.
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, reset } from "./counter.ts";
import { startFavorites, large } from "./scale/data.ts";

function count(importOriginal: () => Promise<unknown>, name: string) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.withCount((mod as { default: Parameters<typeof helper.withCount>[0] }).default, name),
  );
}

// The counter UNDER memo: otherwise it measures element creation, which is what has been lying all along.
function countUnder(importOriginal: () => Promise<unknown>, name: string) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.countUnderMemo(mod as { default: unknown }, name),
  );
}

vi.mock("./listMemo/AppList.tsx", (io) => count(io, "App"));
vi.mock("./listMemo/ThingsMinne.tsx", (io) => countUnder(io, "Things"));
vi.mock("./setVariant/AppArrays.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/ThingsArrays.tsx", (io) => count(io, "Things"));
vi.mock("./scale/AppPlain.tsx", (io) => count(io, "App"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));
vi.mock("../components/Things.tsx", (io) => count(io, "Things"));

async function columns(el: () => ReactElement) {
  const user = userEvent.setup();
  mockFetchOk(large);
  render(el());
  await screen.findByRole("heading", { name: "Things to borrow" });
  await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);

  const t = async (fn: () => Promise<void>) => {
    const start = performance.now();
    await fn();
    return performance.now() - start;
  };
  const batch = async (button: HTMLElement, rounds = 8) => {
    let ms = 0;
    for (let i = 0; i < rounds; i++) ms += await t(() => user.click(button));
    return { ...counts, ms: +(ms / rounds).toFixed(2) };
  };

  const tick = screen.queryByRole("button", { name: /^Untouched/ });
  // Two control probes: a click that only makes App re-render (the list does not move),
  // and a click that changes nothing at all. The latter is the meter's own cost.
  reset();
  const untouched = tick ? await batch(tick) : null;
  reset();
  const nothing = await batch(screen.getByRole("heading", { name: "Things to borrow" }));

  reset();
  const days = await batch(screen.getByRole("button", { name: "More days: Driller" }));

  reset();
  const buttons = await screen.findAllByRole("button", { name: /^Favorite: / });
  let fav = 0;
  for (const i of [100, 120, 140, 160, 180, 200, 220, 240]) fav += await t(() => user.click(buttons[i]));
  const favorite = { ...counts, ms: +(fav / 8).toFixed(2) };

  reset();
  const checkbox = screen.getByRole("checkbox", { name: "Only available" });
  const clear = screen.getByRole("button", { name: "Clear filter" });
  let filt = 0;
  for (let i = 0; i < 8; i++) {
    filt += await t(() => user.click(checkbox));
    filt += await t(() => user.click(clear));
  }
  const filter = { ...counts, ms: +(filt / 16).toFixed(2) };

  return { nothing, untouched, days, favorite, filter };
}

describe("column 9 against 5 and 1, 500 things", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const cases: [string, () => ReactElement][] = [
    ["K9 memo list", () => <AppList startFavorites={startFavorites} />],
    ["K5 booleans", () => <AppArrays startFavorites={startFavorites} />],
    ["K1 plain", () => <AppPlain startFavorites={startFavorites} />],
  ];

  for (const [name, el] of cases) {
    it(name, async () => {
      const r = await columns(el);
      console.log(name, JSON.stringify(r));
      expect(r.days.ms).toBeGreaterThanOrEqual(0);
    }, 120_000);
  }
});

import AppList from "./listMemo/AppList.tsx";
import AppArrays from "./setVariant/AppArrays.tsx";
import AppPlain from "./scale/AppPlain.tsx";
import Button from "../components/Button.tsx";

// The click's own cost, friction-free. No React state, no component re-rendering,
// only user-event + jsdom + act. The document size is the only variable.
it("control: clicking a button that does nothing", async () => {
  const user = userEvent.setup();
  const results: Record<string, number> = {};
  for (const n of [1, 500, 2000]) {
    const { unmount } = render(
      <div>
        {Array.from({ length: n }, (_, i) => (
          <Button key={i}>button {i}</Button>
        ))}
      </div>,
    );
    const buttons = await screen.findAllByRole("button");
    let ms = 0;
    for (let i = 0; i < 8; i++) {
      const start = performance.now();
      await user.click(buttons[Math.min(3, n - 1)]);
      ms += performance.now() - start;
    }
    results[`n${n}`] = +(ms / 8).toFixed(2);

    // The same button, but without user-event: a plain click event inside act().
    // Separates what belongs to the meter from what belongs to the browser.
    const direct = screen.getAllByRole("button")[Math.min(3, n - 1)];
    let d = 0;
    for (let i = 0; i < 8; i++) {
      const start = performance.now();
      await act(async () => {
        direct.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      });
      d += performance.now() - start;
    }
    results[`direct${n}`] = +(d / 8).toFixed(2);
    unmount();
  }
  console.log("Click without work", JSON.stringify(results));
  expect(results.n1).toBeGreaterThanOrEqual(0);
});

// The same thing, four times over, with nothing changing in between.
// This is the spread of the constant, i.e. how large a signal must be to exist.
it("control: repeating a click that does nothing", async () => {
  const user = userEvent.setup();
  render(
    <div>
      {Array.from({ length: 500 }, (_, i) => (
        <Button key={i}>button {i}</Button>
      ))}
    </div>,
  );
  const button = screen.getAllByRole("button")[3];
  const batcher: number[] = [];
  for (let b = 0; b < 4; b++) {
    let ms = 0;
    for (let i = 0; i < 8; i++) {
      const start = performance.now();
      await user.click(button);
      ms += performance.now() - start;
    }
    batcher.push(+(ms / 8).toFixed(2));
  }
  const min = Math.min(...batcher);
  const max = Math.max(...batcher);
  console.log("Spread on 500 buttons, no work", JSON.stringify({ batcher, min, max, span: +(max - min).toFixed(2) }));
  expect(max).toBeGreaterThanOrEqual(min);
});
