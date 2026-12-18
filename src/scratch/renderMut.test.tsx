// Column 10: the mutation twin. Same button, same data, same components as column 9 —
// the difference is one line: `toggle` mutates the Set in place instead of building a new one.
// The goal is not the count this time. It is what the screen says afterwards.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";
import { counts, reset } from "./counter.ts";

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

vi.mock("./mutate/AppMut.tsx", (io) => count(io, "App"));
vi.mock("./listMemo/AppList.tsx", (io) => count(io, "App"));
vi.mock("./listMemo/ThingsMinne.tsx", (io) => countUnder(io, "Things"));
vi.mock("../components/StatusBadge.tsx", (io) => count(io, "cardRenders"));

async function run(mount: () => ReactElement) {
  const user = userEvent.setup();
  mockFetchOk(things);
  render(mount());
  await screen.findByRole("heading", { name: "Things to borrow" });
  const heart = () => screen.getByRole("button", { name: "Favorite: Pyramid" }).textContent;
  const title = () => screen.getByText(/^Favorites:/).textContent?.trim();

  reset();
  await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
  const afterClick: Record<string, string | number> = { ...counts, heart: heart(), title: title() };

  reset();
  await user.click(screen.getByRole("button", { name: /^Untouched/ }));
  const afterTick: Record<string, string | number> = { ...counts, heart: heart(), title: title() };

  return { afterClick, afterTick };
}

describe("column 10: the mutation twin", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mutated: the click renders nothing, and then the screen says two different things", async () => {
    const r = await run(() => <AppMut />);
    console.log("MUTATED", JSON.stringify(r));
    expect(r.afterClick.heart).toBe("♡");
    expect(r.afterTick.title).toBe("Favorites: 1");
    expect(r.afterTick.heart).toBe("♡");
  });

  it("column 9, same click: heart and number agree", async () => {
    const r = await run(() => <AppList />);
    console.log("COLUMN 9", JSON.stringify(r));
    expect(r.afterClick.heart).toBe("♥");
    expect(r.afterClick.title).toBe("Favorites: 1");
    expect(r.afterClick.cardRenders).toBe(1);
  });
});

import AppMut from "./mutate/AppMut.tsx";
import AppList from "./listMemo/AppList.tsx";
