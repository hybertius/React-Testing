// Column 7 against columns 5 and 6, on THREE clicks. The third click is what separates them:
// a filter change that does not touch favorites or loans at all.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, reset } from "./counter.ts";

function count(importOriginal: () => Promise<unknown>, name: string) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.withCount((mod as { default: Parameters<typeof helper.withCount>[0] }).default, name),
  );
}

vi.mock("./setVariant/AppArrays.tsx", (io) => count(io, "App"));
vi.mock("./setDeep/AppDeep.tsx", (io) => count(io, "App"));
vi.mock("./setNative/AppSetState.tsx", (io) => count(io, "App"));
vi.mock("./setVariant/ThingsArrays.tsx", (io) => count(io, "Things"));
vi.mock("./setVariant/ThingsSets.tsx", (io) => count(io, "Things"));
vi.mock("./setDeep/ThingsDeep.tsx", async (importOriginal) => {
  const [helper, mod] = await Promise.all([import("./counter.ts"), importOriginal()]);
  const m = mod as { ThingsDeep: unknown; ThingsDeepMemo: unknown };
  return {
    ThingsDeep: helper.withCount(m.ThingsDeep as never, "Things").default,
    ThingsDeepMemo: helper.withCount(m.ThingsDeepMemo as never, "Things").default,
  };
});
vi.mock("./setNative/ThingsNat.tsx", (io) => count(io, "Things"));
vi.mock("../components/Layout.tsx", (io) => count(io, "Layout"));
vi.mock("../components/Header.tsx", (io) => count(io, "Header"));
vi.mock("../components/Footer.tsx", (io) => count(io, "Footer"));
vi.mock("../components/Filter.tsx", (io) => count(io, "Filter"));
vi.mock("../components/Card.tsx", (io) => count(io, "Card"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));
vi.mock("../components/LoanList.tsx", (io) => count(io, "LoanList"));
vi.mock("../components/Button.tsx", (io) => count(io, "Button"));

import AppArrays from "./setVariant/AppArrays.tsx";
import AppDeep from "./setDeep/AppDeep.tsx";
import AppSetState from "./setNative/AppSetState.tsx";

const read = (name: string) => counts[name] ?? 0;
const row = () => ({
  card: read("cardRenders"),
  has: read("hasCalls"),
  renderBuild: read("setInserts"),
  writeBuild: read("writeBuilds"),
  writeInserts: read("writeInserts"),
});

async function runThreeClicks(label: string, App: ComponentType) {
  const user = userEvent.setup();
  mockFetchOk(things);
  render(<App />);
  await screen.findAllByRole("article");
  await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
  reset();

  const results: Record<string, Record<string, number>> = {};

  await user.click(screen.getByRole("button", { name: "More days: Driller" }));
  results.days = row();
  reset();

  await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
  results.favorite = row();
  reset();

  // Third click: touches none of the maps at all.
  await user.click(screen.getByRole("checkbox", { name: "Only available" }));
  results.filter = row();
  reset();

  console.log(label, JSON.stringify(results));
  expect(results.days.card).toBeGreaterThanOrEqual(0);
}

describe("Set in state against derived Set", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("column 5: booleans, array scan", () => runThreeClicks("K5", AppArrays));
  it("column 6: derived Set, full memo chain", () => runThreeClicks("K6", (props) => <AppDeep {...props} memory="chain" />));
  it("column 6: derived Set, memo but broken chain", () => runThreeClicks("K6b", (props) => <AppDeep {...props} memory="memo" />));
  it("column 7: the Sets live in state", () => runThreeClicks("K7", AppSetState));
});
