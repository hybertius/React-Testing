// Temporary meter C: memo WITH a comparison that ignores the function props.
// It is cheating (the comparison assumes callbacks behave the same) but it shows the ceiling:
// how many cards NEVER changed anything visible.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement, memo } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";

const m = vi.hoisted(() => ({
  card: 0,
  name: [] as string[],
  reset: () => {
    m.card = 0;
    m.name = [];
  },
}));

vi.mock("../components/ThingKort.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/ThingKort.tsx")>();
  const Real = mod.default;
  const Counter = (props: Parameters<typeof Real>[0]) => {
    m.card += 1;
    m.name.push(props.thing.name);
    return createElement(Real, props);
  };
  return {
    default: memo(Counter, (a, b) => a.thing === b.thing && a.favorite === b.favorite && a.loaned === b.loaned),
  };
});

import App from "../App.tsx";

describe("memo with comparator that ignores callbacks", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("measures how many cards actually need to re-render", async () => {
    const user = userEvent.setup();
    mockFetchOk(things);
    render(<App />);
    await screen.findAllByRole("article");
    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
    m.reset();

    await user.click(screen.getByRole("button", { name: "More days: Driller" }));
    const afterDays = { card: m.card, name: [...m.name] };
    m.reset();

    await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
    const afterFavorite = { card: m.card, name: [...m.name] };

    console.log(JSON.stringify({ afterDays, afterFavorite }, null, 1));
    expect(afterDays.card).toBeLessThanOrEqual(8);
  });
});
