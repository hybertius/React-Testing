// Temporary meter D: the same measurement AFTER App.tsx got useCallback and ThingKort got memo.
// ThingKort is DELIBERATELY not mocked – then the counter would end up ABOVE memo and always overshoot.
// StatusBadge is the card's first child, so its count = how many card bodies actually rendered.
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { things } from "../data/things.ts";
import { mockFetchOk } from "../test/helpers.ts";

const counts = vi.hoisted(() => {
  const c: Record<string, number> = {};
  return c;
});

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
vi.mock("../components/Layout.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Layout.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Layout = (counts.Layout ?? 0) + 1;
      return Real(props);
    },
  };
});
vi.mock("../components/Header.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Header.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Header = (counts.Header ?? 0) + 1;
      return Real(props);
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
      return Real(props);
    },
  };
});
vi.mock("../components/Card.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Card.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Card = (counts.Card ?? 0) + 1;
      return Real(props);
    },
  };
});
vi.mock("../components/Things.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Things.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Things = (counts.Things ?? 0) + 1;
      return Real(props);
    },
  };
});
vi.mock("../components/StatusBadge.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/StatusBadge.tsx")>();
  const Real = mod.default;
  return {
    // card body that actually rendered
    default: (props: ComponentProps<typeof Real>) => {
      counts.cardRenders = (counts.cardRenders ?? 0) + 1;
      return Real(props);
    },
  };
});
vi.mock("../components/LoanList.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/LoanList.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.LoanList = (counts.LoanList ?? 0) + 1;
      return Real(props);
    },
  };
});
vi.mock("../components/Button.tsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../components/Button.tsx")>();
  const Real = mod.default;
  return {
    default: (props: ComponentProps<typeof Real>) => {
      counts.Button = (counts.Button ?? 0) + 1;
      return Real(props);
    },
  };
});

import App from "../App.tsx";

describe("render counting after useCallback + memo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("measures what a dispatch re-renders now", async () => {
    const user = userEvent.setup();
    mockFetchOk(things);
    render(<App />);
    await screen.findAllByRole("article");
    await user.click((await screen.findAllByRole("button", { name: "Borrow" }))[0]);
    const reset = () => {
      for (const key of Object.keys(counts)) delete counts[key];
    };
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
