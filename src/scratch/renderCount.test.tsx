// First meter: how many components re-render from ONE dispatch?
// The values are printed with console.log, so run the file on its own:  npx vitest run src/scratch
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";

const { counts, reset } = vi.hoisted(() => {
  const c: Record<string, number> = {};
  return {
    counts: c,
    reset: () => {
      for (const key of Object.keys(c)) delete c[key];
    },
  };
});

// One counter per module: the same component, one more counter.
vi.mock("../App.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../App.tsx")>();
  const Real = mod.default;
  return {
    default: () => {
      counts.App = (counts.App ?? 0) + 1;
      return Real();
    },
  };
});

// vi.mock is hoisted above imports, so each module has to be spelled out separately.
vi.mock("../components/Layout.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Layout.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Layout = (counts.Layout ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/Header.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Header.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Header = (counts.Header ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/Footer.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Footer.tsx")>();
  const Real = mod.default;
  return {
    default: () => {
      counts.Footer = (counts.Footer ?? 0) + 1;
      return Real();
    },
  };
});
vi.mock("../components/Filter.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Filter.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Filter = (counts.Filter ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/Card.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Card.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Card = (counts.Card ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/Things.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Things.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Things = (counts.Things ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/ThingKort.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/ThingKort.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.ThingKort = (counts.ThingKort ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/StatusBadge.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/StatusBadge.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.StatusBadge = (counts.StatusBadge ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/LoanList.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/LoanList.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.LoanList = (counts.LoanList ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});
vi.mock("../components/Button.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Button.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Button = (counts.Button ?? 0) + 1;
      return createElement(Real, props);
    },
  };
});

import App from "../App.tsx";

describe("render counting", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("measures what a dispatch actually re-renders", async () => {
    const user = userEvent.setup();
    mockFetchOk(things);
    render(<App />);
    await screen.findAllByRole("article");
    const start = { ...counts };
    reset();

    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
    const afterBorrow = { ...counts };
    reset();

    await user.click(screen.getByRole("button", { name: "More days: Driller" }));
    const afterDays = { ...counts };
    reset();

    await user.click(screen.getByRole("button", { name: "Favorite: Pyramid" }));
    const afterFavorite = { ...counts };

    console.log(
      JSON.stringify({ start, afterBorrow, afterDays, afterFavorite }, null, 1),
    );

    expect(afterBorrow.App).toBeGreaterThan(0);
  });
});
