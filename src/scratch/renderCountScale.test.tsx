// Column 8: the same columns, 500 things and 50 favorites from the start.
// Here time is measured, because there is time to measure. 8 clicks per interaction, mean per click.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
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

vi.mock("./scale/AppPlain.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/AppArrays.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/AppSets.tsx", (io) => count(io, "App"));
vi.mock("./setDeep/AppDeep.tsx", (io) => count(io, "App"));
vi.mock("./setNative/AppSetState.tsx", (io) => count(io, "App"));
vi.mock("../components/Things.tsx", (io) => count(io, "Things"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));
vi.mock("./setVariant/ThingsArrays.tsx", (io) => count(io, "Things"));
vi.mock("./setVariant/ThingsSets.tsx", (io) => count(io, "Things"));
vi.mock("./setNative/ThingsNat.tsx", (io) => count(io, "Things"));
// Column 1's cards are memoised in the working copy but memo never holds there, so the counter is folded
// in UNDER memo (the memo object's .type) to measure renders, not element creation.
vi.mock("../components/ThingKort.tsx", async (importOriginal) => {
  const [helper, mod] = (await Promise.all([import("./counter.ts"), importOriginal()])) as [
    typeof import("./counter.ts"),
    { default: unknown },
  ];
  const inner = (mod.default as { type?: unknown }).type ?? mod.default;
  return { default: helper.withCount(inner as never, "plainCard").default };
});
vi.mock("./setDeep/ThingsDeep.tsx", async (importOriginal) => {
  const [helper, mod] = await Promise.all([import("./counter.ts"), importOriginal()]);
  const m = mod as { ThingsDeep: unknown; ThingsDeepMemo: unknown };
  return {
    ThingsDeep: helper.withCount(m.ThingsDeep as never, "Things").default,
    ThingsDeepMemo: helper.withCount(m.ThingsDeepMemo as never, "Things").default,
  };
});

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

  reset();
  const plus = screen.getByRole("button", { name: "More days: Driller" });
  const checkbox = screen.getByRole("checkbox", { name: "Only available" });
  const clear = screen.getByRole("button", { name: "Clear filter" });
  let days = 0;
  for (let i = 0; i < 8; i++) days += await t(() => user.click(plus));
  const afterDays = { ...counts, ms: +(days / 8).toFixed(2) };
  reset();

  // Eight different hearts, far beyond the 50 seeded favorites.
  // The buttons are fetched ONCE: looking up 500 roles eight times would be measuring the query.
  const buttons = await screen.findAllByRole("button", { name: /^Favorite: / });
  let fav = 0;
  for (const index of [100, 120, 140, 160, 180, 200, 220, 240]) fav += await t(() => user.click(buttons[index]));
  const afterFavorite = { ...counts, ms: +(fav / 8).toFixed(2) };
  reset();

  let filt = 0;
  for (let i = 0; i < 8; i++) {
    filt += await t(() => user.click(checkbox));
    filt += await t(() => user.click(clear));
  }
  const afterFilter = { ...counts, ms: +(filt / 16).toFixed(2) };
  reset();

  return { days: afterDays, favorite: afterFavorite, filter: afterFilter };
}

describe("500 things", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const cases: [string, () => ReactElement][] = [
    ["K1 plain", () => <AppPlain startFavorites={startFavorites} />],
    ["K5 booleans", () => <AppArrays startFavorites={startFavorites} />],
    ["K5b Set-built-per-render", () => <AppSets startFavorites={startFavorites} />],
    ["K6b Set prop, broken chain", () => <AppDeep memory="memo" startFavorites={startFavorites} />],
    ["K7 Set in state", () => <AppSetState startFavorites={startFavorites} />],
  ];

  for (const [name, el] of cases) {
    it(name, async () => {
      const r = await columns(el);
      console.log(name, JSON.stringify(r));
      expect(r.days.ms).toBeGreaterThanOrEqual(0);
    }, 120_000);
  }
});

import AppPlain from "./scale/AppPlain.tsx";
import AppArrays from "./setVariant/AppArrays.tsx";
import AppSets from "./setVariant/AppSets.tsx";
import AppDeep from "./setDeep/AppDeep.tsx";
import AppSetState from "./setNative/AppSetState.tsx";
