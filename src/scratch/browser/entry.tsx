// The browser meter. The same columns, the same counters, but rendering happens in Chrome with
// real layout and painting, and the click is a real click — no userEvent in between.
//
// The timing is NOT here. React 19 spins up a discrete event in a microtask,
// so performance.now() around click() itself measures nothing. Node runs the CDP metrics
// (ScriptDuration, LayoutDuration, RecalcStyleDuration) around each interaction instead.
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { counts, reset } from "../counter.ts";
import { startFavorites, large } from "../scale/data.ts";
import AppPlain from "../scale/AppPlain.tsx";
import AppArrays from "../setVariant/AppArrays.tsx";
import AppDeep from "../setDeep/AppDeep.tsx";
import AppSetState from "../setNative/AppSetState.tsx";
import AppList from "../listMemo/AppList.tsx";
import type { ReactElement } from "react";

// Same data, no network round trip: fetch is intercepted and answers with the things list.
window.fetch = (async () => ({
  ok: true,
  status: 200,
  json: async () => large,
})) as unknown as typeof fetch;

async function frame() {
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
}

async function waitFor(selector: string) {
  for (let i = 0; i < 200; i++) {
    if (document.querySelector(selector)) return true;
    await frame();
  }
  return false;
}

const COLUMNS: [string, () => ReactElement][] = [
  ["K1 plain", () => <AppPlain startFavorites={startFavorites} />],
  ["K5 booleans", () => <AppArrays startFavorites={startFavorites} />],
  ["K6b memo", () => <AppDeep memory="memo" startFavorites={startFavorites} />],
  ["K6b chain", () => <AppDeep memory="chain" startFavorites={startFavorites} />],
  ["K7 Set in state", () => <AppSetState startFavorites={startFavorites} />],
  ["K9 memo list", () => <AppList startFavorites={startFavorites} />],
];

const STEPS = ["nothing", "untouched", "days", "favorite", "checkbox", "clear"] as const;
const COUNTS: Record<string, number> = { nothing: 8, untouched: 8, days: 8, favorite: 8, checkbox: 8, clear: 8 };

const root = createRoot(document.getElementById("root")!);
type Context = Partial<Record<(typeof STEPS)[number], HTMLElement>> & { name: string };
let ctx: Context | null = null;

async function openColumn(i: number): Promise<string> {
  const [name, el] = COLUMNS[i];
  const all = (selector: string) => Array.from(document.querySelectorAll(selector)) as HTMLElement[];
  const namesOf = (b: HTMLElement): string[] => [b.getAttribute("aria-label") ?? "", b.textContent?.trim() ?? ""];
  const button = (text: string) => {
    const found = all("button").find((b) => namesOf(b).includes(text));
    if (!found) throw new Error(`no "${text}" among ${all("button").length}`);
    return found;
  };

  flushSync(() => root.render(el()));
  if (!(await waitFor("#things"))) throw new Error(`the list did not show up in ${name}`);
  button("Borrow").click();
  await frame();

  ctx = {
    name,
    nothing: all("#things-title")[0],
    untouched: all("button").find((b) => namesOf(b).some((s) => /^Untouched/.test(s))),
    days: button("More days: Driller"),
    favorite: all('button[aria-label^="Favorite: "]')[300],
    checkbox: all('input[type="checkbox"]')[0],
    clear: button("Clear filter"),
  };
  return name;
}

// One step: N clicks, wait for painting between each, and hand over the counters.
async function step(stepName: string): Promise<{ counters: Record<string, number>; clicks: number }> {
  if (!ctx) throw new Error("no column opened");
  const target = ctx[stepName as (typeof STEPS)[number]];
  if (!target) return { counters: {}, clicks: 0 };
  reset();
  const n = COUNTS[stepName] ?? 8;
  for (let i = 0; i < n; i++) {
    target.click();
    await frame();
  }
  return { counters: { ...counts }, clicks: n };
}

// @ts-expect-error page globals
window.__steps = () => STEPS;
// @ts-expect-error page globals
window.__count = () => COLUMNS.length;
// @ts-expect-error page globals
window.__open = async (i: number) => {
  try {
    return { name: await openColumn(i) };
  } catch (error) {
    return { error: String(error) };
  }
};
// @ts-expect-error page globals
window.__step = async (s: string) => {
  try {
    return await step(s);
  } catch (error) {
    return { error: String(error) };
  }
};
// @ts-expect-error page globals
window.__end = () => {
  ctx = null;
  flushSync(() => root.render(null));
};
// @ts-expect-error page globals
window.__frame = async () => {
  const t: number[] = [];
  for (let i = 0; i < 8; i++) {
    const s = performance.now();
    await frame();
    t.push(+(performance.now() - s).toFixed(2));
  }
  return t;
};
