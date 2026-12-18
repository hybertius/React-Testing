// The 6b probe: what does a click that no thing listens to cost, in each column?
// The same Untouched button that column 9 had, now in 6b (new/memo/chain) and in 5.
// 500 things, one loan first (so that loans is not empty), then one tick.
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
function countUnder(importOriginal: () => Promise<unknown>, name: string) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.countUnderMemo(mod as { default: unknown }, name),
  );
}

vi.mock("./listMemo/AppList.tsx", (io) => count(io, "App"));
vi.mock("./listMemo/ThingsMinne.tsx", (io) => countUnder(io, "Things"));
vi.mock("./setVariant/AppArrays.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/ThingsArrays.tsx", (io) => count(io, "Things"));
vi.mock("./setDeep/AppDeep.tsx", (io) => count(io, "App"));
vi.mock("./setDeep/ThingsDeep.tsx", async (importOriginal) => {
  const [helper, mod] = await Promise.all([import("./counter.ts"), importOriginal()]);
  const m = mod as { ThingsDeep: never; ThingsDeepMemo: never };
  return {
    ThingsDeep: helper.withCount(m.ThingsDeep, "Things").default,
    ThingsDeepMemo: helper.withCount(m.ThingsDeepMemo, "Things").default,
  };
});
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));

async function tick(el: () => ReactElement) {
  const user = userEvent.setup();
  mockFetchOk(large);
  render(el());
  await screen.findByRole("heading", { name: "Things to borrow" });
  await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
  reset();
  await user.click(screen.getByRole("button", { name: /^Untouched/ }));
  return { ...counts };
}

describe("6b probe: Untouched in every column, 500 things", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const cases: [string, () => ReactElement][] = [
    ["K9 memo list", () => <AppList startFavorites={startFavorites} />],
    ["K5 booleans", () => <AppArrays startFavorites={startFavorites} />],
    ["K6b new", () => <AppDeep memory="new" startFavorites={startFavorites} />],
    ["K6b memo", () => <AppDeep memory="memo" startFavorites={startFavorites} />],
    ["K6b chain", () => <AppDeep memory="chain" startFavorites={startFavorites} />],
  ];

  for (const [name, el] of cases) {
    it(name, async () => {
      const r = await tick(el);
      console.log(
        name,
        JSON.stringify({
          App: r.App ?? 0,
          Things: r.Things ?? 0,
          cardRenders: r.cardRenders ?? 0,
          hasCalls: r.hasCalls ?? 0,
          comparisons: r.comparisons ?? 0,
          setInserts: r.setInserts ?? 0,
          writeBuilds: r.writeBuilds ?? 0,
        }),
      );
      expect(r.App).toBeGreaterThan(0);
    }, 60_000);
  }
});

import AppList from "./listMemo/AppList.tsx";
import AppArrays from "./setVariant/AppArrays.tsx";
import AppDeep from "./setDeep/AppDeep.tsx";
