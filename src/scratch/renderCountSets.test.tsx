// Temporary meter F: array scan against Set. Same card, same booleans, different ways of counting.
// The render counter is NOT changed by a Set – it only measures the prop calculation that happens BEFORE
// memo even gets to skip. Hence two measures: rendering (unchanged) and work (changes).
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, cardProps, reset } from "./counter.ts";

function count(importOriginal: () => Promise<unknown>, name: string) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.withCount(
      (mod as { default: Parameters<typeof helper.withCount>[0] }).default,
      name,
    ),
  );
}

vi.mock("./setVariant/AppArrays.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/AppSets.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/ThingsArrays.tsx", (io) => count(io, "Things"));
vi.mock("./setVariant/ThingsSets.tsx", (io) => count(io, "Things"));
vi.mock("../components/Layout.tsx", (io) => count(io, "Layout"));
vi.mock("../components/Header.tsx", (io) => count(io, "Header"));
vi.mock("../components/Footer.tsx", (io) => count(io, "Footer"));
vi.mock("../components/Filter.tsx", (io) => count(io, "Filter"));
vi.mock("../components/Card.tsx", (io) => count(io, "Card"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));
vi.mock("../components/LoanList.tsx", (io) => count(io, "LoanList"));
vi.mock("../components/Button.tsx", (io) => count(io, "Button"));

import AppArrays from "./setVariant/AppArrays.tsx";
import AppSets from "./setVariant/AppSets.tsx";

// The results are saved between the two its so the prop lists can be compared word for word.
const outcomes: Record<string, string[]> = {};

async function runTwoClicks(App: ComponentType) {
  const user = userEvent.setup();
  mockFetchOk(things);
  render(<App />);
  await screen.findAllByRole("article");
  await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
  reset();

  await user.click(screen.getByRole("button", { name: "More days: Driller" }));
  const days = { ...counts, props: cardProps.join(" ") };
  reset();

  await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
  const favorite = { ...counts, props: cardProps.join(" ") };
  reset();

  const sum = (c: { [k: string]: number | string }) =>
    Object.entries(c).reduce((n, [k, v]) => n + (k === "props" || k === "hasCalls" || k === "setBuilds" || k === "setInserts" || k === "comparisons" ? 0 : (v as number)), 0);

  return {
    days: { ...days, renderTotal: sum(days) },
    favorite: { ...favorite, renderTotal: sum(favorite) },
  };
}

describe("array scan against Set", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("measures the array column", async () => {
    outcomes.array = [];
    const r = await runTwoClicks(AppArrays);
    console.log("ARRAY", JSON.stringify(r, null, 1));
    outcomes.array = [r.days.props, r.favorite.props];
    expect(r.days.renderTotal).toBeGreaterThan(0);
  });

  it("measures the set column", async () => {
    const r = await runTwoClicks(AppSets);
    console.log("SET", JSON.stringify(r, null, 1));
    outcomes.set = [r.days.props, r.favorite.props];
    expect(r.days.renderTotal).toBeGreaterThan(0);
  });

  it("proves the cards got exactly the same props", () => {
    expect(outcomes.set).toEqual(outcomes.array);
  });
});
