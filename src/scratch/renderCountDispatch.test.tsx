// Temporary meter E: the dispatch variant. The same two clicks as in the other meters.
// ThingKortVariant is DELIBERATELY not mocked – a counter above memo only measures that the element
// was created, not that the component rendered. StatusBadge is the card's first child, so its count
// = how many card bodies actually rendered.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, reset } from "./counter.ts";

// The factory is hoisted: no top-level variables, only a dynamic import of the helper.
function count(importOriginal: () => Promise<unknown>, name: string, extra = false) {
  return Promise.all([import("./counter.ts"), importOriginal()]).then(([helper, mod]) =>
    helper.withCount(
      (mod as { default: Parameters<typeof helper.withCount>[0] }).default,
      name,
      extra ? helper.trackIdentity : undefined,
    ),
  );
}

vi.mock("./dispatchVariant/AppVariant.tsx", (io) => count(io, "App"));
vi.mock("./dispatchVariant/ThingsVariant.tsx", (io) => count(io, "Things", true));
vi.mock("../components/Layout.tsx", (io) => count(io, "Layout"));
vi.mock("../components/Header.tsx", (io) => count(io, "Header"));
vi.mock("../components/Footer.tsx", (io) => count(io, "Footer"));
vi.mock("../components/Filter.tsx", (io) => count(io, "Filter"));
vi.mock("../components/Card.tsx", (io) => count(io, "Card"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));
vi.mock("../components/LoanList.tsx", (io) => count(io, "LoanList"));
vi.mock("../components/Button.tsx", (io) => count(io, "Button"));

import AppVariant from "./dispatchVariant/AppVariant.tsx";

describe("render counting for the dispatch variant", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("measures what a dispatch re-renders without a single useCallback", async () => {
    const user = userEvent.setup();
    mockFetchOk(things);
    render(<AppVariant />);
    await screen.findAllByRole("article");
    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
    reset();

    await user.click(screen.getByRole("button", { name: "More days: Driller" }));
    const afterDays = { ...counts };
    reset();

    await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
    const afterFavorite = { ...counts };

    console.log(JSON.stringify({ afterDays, afterFavorite }, null, 1));

    expect(afterDays.App).toBeGreaterThan(0);
  });
});
