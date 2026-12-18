// Temporary meter B: does React.memo save the cards? The counter sits INSIDE the real component,
// so a number that does not increase means memo actually skipped the render.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, memo } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";

const m = vi.hoisted(() => ({
  card: 0,
  sameOnBorrow: 0,
  newOnBorrow: 0,
  lastOnBorrow: null as unknown,
  reset: () => {
    m.card = 0;
    m.sameOnBorrow = 0;
    m.newOnBorrow = 0;
  },
}));

vi.mock("../components/ThingKort.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/ThingKort.tsx")>();
  const Real = mod.default;
  const Counter = (props: Parameters<typeof Real>[0]) => {
    m.card += 1;
    if (props.onBorrow === m.lastOnBorrow) m.sameOnBorrow += 1;
    else m.newOnBorrow += 1;
    m.lastOnBorrow = props.onBorrow;
    return createElement(Real, props);
  };
  return { default: memo(Counter) };
});

import App from "../App.tsx";

describe("memo on ThingKort", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("measures whether memo skips the cards", async () => {
    const user = userEvent.setup();
    mockFetchOk(things);
    render(<App />);
    await screen.findAllByRole("article");
    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
    m.reset();

    await user.click(screen.getByRole("button", { name: "More days: Driller" }));
    const afterDays = { card: m.card, sameOnBorrow: m.sameOnBorrow, newOnBorrow: m.newOnBorrow };
    m.reset();

    await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
    const afterFavorite = { card: m.card, sameOnBorrow: m.sameOnBorrow, newOnBorrow: m.newOnBorrow };

    console.log(JSON.stringify({ afterDays, afterFavorite }, null, 1));
    expect(afterDays.card).toBeGreaterThanOrEqual(0);
  });
});
