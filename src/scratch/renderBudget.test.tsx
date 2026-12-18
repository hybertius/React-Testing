// Budget guard. Not a measurement — a condition that makes the cost impossible to ignore.
// The numbers are the box from columns 1–9, with headroom for the jsdom click that is noise.
// Green test guards say what IS right in the DOM. They say nothing about how many times
// it rendered to get there, and that is the door this file closes.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, reset } from "./counter.ts";
import { startFavorites, large } from "./scale/data.ts";

const BUDGET = {
  untouchedList: 0, // a list that does not move should not render at all
  untouchedCards: 0, // ...and no card should even be created
  daysCards: 2, // the loan list's content changes, no thing map does
  favoriteCards: 2, // a heart can reasonably touch its own card
  filterCards: 60, // 500 things are filtered to 429 available: a selection, not a scan
};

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
vi.mock("./setDeep/AppDeep.tsx", (io) => count(io, "App"));
vi.mock("./setDeep/ThingsDeep.tsx", (io) =>
  Promise.all([import("./counter.ts"), io()]).then(([helper, mod]) => {
    const m = mod as { ThingsDeep: unknown; ThingsDeepMemo: unknown };
    return {
      ThingsDeep: helper.withCount(m.ThingsDeep as never, "Things").default,
      ThingsDeepMemo: helper.withCount(m.ThingsDeepMemo as never, "Things").default,
    };
  }),
);
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));

async function start(el: () => ReactElement) {
  const user = userEvent.setup();
  mockFetchOk(large);
  render(el());
  await screen.findByRole("heading", { name: "Things to borrow" });
  return user;
}

describe("render budget", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("column 9 keeps the budget", async () => {
    const user = await start(() => <AppList startFavorites={startFavorites} />);
    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);

    reset();
    await user.click(screen.getByRole("button", { name: /^Untouched/ }));
    expect(counts.Things ?? 0).toBeLessThanOrEqual(BUDGET.untouchedList);
    expect(counts.cardRenders ?? 0).toBeLessThanOrEqual(BUDGET.untouchedCards);

    reset();
    await user.click(screen.getByRole("button", { name: "More days: Driller" }));
    expect(counts.cardRenders ?? 0).toBeLessThanOrEqual(BUDGET.daysCards);

    reset();
    const buttons = await screen.findAllByRole("button", { name: /^Favorite: / });
    await user.click(buttons[300]);
    expect(counts.cardRenders ?? 0).toBeLessThanOrEqual(BUDGET.favoriteCards);

    reset();
    await user.click(screen.getByRole("checkbox", { name: "Only available" }));
    expect(counts.cardRenders ?? 0).toBeLessThanOrEqual(BUDGET.filterCards);
  }, 120_000);

  // Documented violation, on purpose. As long as column 6b passes a Set as a prop, this
  // number applies; if the coarseness is fixed it drops and someone has to go in and rewrite it.
  it("column 6b breaks the same budget", async () => {
    const user = await start(() => <AppDeep memory="memo" startFavorites={startFavorites} />);
    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);

    reset();
    await user.click(screen.getByRole("checkbox", { name: "Only available" }));
    expect(counts.cardRenders ?? 0).toBeGreaterThan(BUDGET.filterCards);
  }, 120_000);
});

import AppList from "./listMemo/AppList.tsx";
import AppDeep from "./setDeep/AppDeep.tsx";
