// Temporary meter G: the Sets are SENT DOWN as a prop instead of being ticked off up top.
// Three branches, the same two clicks:
//   "new"   – the Sets are built on every render
//   "memo"  – useMemo on props.favorites / props.loanedIds, but App gives a new array on every render
//   "chain" – App also memoises the array, so the useMemo deps are actually stable
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, reset } from "./counter.ts";

function count(importOriginal: () => Promise<unknown>, name: string) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.withCount((mod as { default: Parameters<typeof helper.withCount>[0] }).default, name),
  );
}

vi.mock("./setDeep/AppDeep.tsx", (io) => count(io, "App"));
vi.mock("./setDeep/ThingsDeep.tsx", async (importOriginal) => {
  const [helper, mod] = await Promise.all([import("./counter.ts"), importOriginal()]);
  const m = mod as { ThingsDeep: Function; ThingsDeepMemo: Function };
  return {
    ThingsDeep: helper.withCount(m.ThingsDeep as never, "Things").default,
    ThingsDeepMemo: helper.withCount(m.ThingsDeepMemo as never, "Things").default,
  };
});
vi.mock("../components/Layout.tsx", (io) => count(io, "Layout"));
vi.mock("../components/Header.tsx", (io) => count(io, "Header"));
vi.mock("../components/Footer.tsx", (io) => count(io, "Footer"));
vi.mock("../components/Filter.tsx", (io) => count(io, "Filter"));
vi.mock("../components/Card.tsx", (io) => count(io, "Card"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));
vi.mock("../components/LoanList.tsx", (io) => count(io, "LoanList"));
vi.mock("../components/Button.tsx", (io) => count(io, "Button"));

import AppDeep from "./setDeep/AppDeep.tsx";

async function runTwoClicks(memory: "new" | "memo" | "chain") {
  const user = userEvent.setup();
  mockFetchOk(things);
  render(<AppDeep memory={memory} />);
  await screen.findAllByRole("article");
  await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
  reset();

  await user.click(screen.getByRole("button", { name: "More days: Driller" }));
  const days = { ...counts };
  reset();

  await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
  const favorite = { ...counts };
  reset();

  return { memory, days, favorite };
}

describe("Set as prop, in three memo steps", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  for (const memory of ["new", "memo", "chain"] as const) {
    it(`measures ${memory}`, async () => {
      const r = await runTwoClicks(memory);
      console.log(
        memory.toUpperCase(),
        JSON.stringify(
          {
            days: {
              cardRenders: r.days.cardRenders ?? 0,
              calls: r.days.hasCalls ?? 0,
              built: r.days.setInserts ?? 0,
            },
            favorite: {
              cardRenders: r.favorite.cardRenders ?? 0,
              calls: r.favorite.hasCalls ?? 0,
              built: r.favorite.setInserts ?? 0,
            },
          },
          null,
          1,
        ),
      );
      expect(r.days.App).toBeGreaterThan(0);
    });
  }
});
