// Shared counter for the meters in src/scratch. One wrapper per module, no repeated code in the test file.
import { memo, type ReactNode } from "react";

export const counts: Record<string, number> = {};

export function reset() {
  for (const key of Object.keys(counts)) delete counts[key];
  cardProps.length = 0;
}

// The counter sits ABOVE the component, so it counts every time React reconciles the child.
// For memoised components that is element creation, not rendering – which is why the card body
// is measured via StatusBadge instead.
export function withCount(
  Real: (props: never) => unknown,
  name: string,
  extra?: (props: Record<string, unknown>) => void,
) {
  return {
    default: (props: Record<string, unknown>) => {
      counts[name] = (counts[name] ?? 0) + 1;
      extra?.(props);
      return (Real as (p: unknown) => unknown)(props);
    },
  };
}

// Column 9: the counter must sit UNDER memo, otherwise it measures that the element was created
// and not that the component rendered. Looks up the memo box, counts inside it, puts the lid back on.
export function countUnderMemo(mod: { default: unknown }, name: string) {
  const inner = ((mod.default as { type?: unknown }).type ?? mod.default) as (p: unknown) => ReactNode;
  return {
    default: memo((props: Record<string, unknown>) => {
      counts[name] = (counts[name] ?? 0) + 1;
      return inner(props);
    }),
  };
}

// The browser meter: counts a component without deciding for it whether it is memoised.
// The .type lookup only exists on a memo object, so that is the trick.
export function countComponent(mod: Record<string, unknown>, name: string, exportName?: string) {
  const wrapped = (exportName ? mod[exportName] : mod.default) as
    | { type?: unknown; compare?: unknown }
    | ((p: unknown) => ReactNode)
    | undefined;
  if (!wrapped) throw new Error(`found no component for ${name}`);
  const inner = typeof (wrapped as { type?: unknown }).type === "function"
    ? ((wrapped as { type: (p: unknown) => ReactNode }).type)
    : (wrapped as (p: unknown) => ReactNode);
  const counted = (props: Record<string, unknown>) => {
    counts[name] = (counts[name] ?? 0) + 1;
    return inner(props);
  };
  return {
    default: typeof (wrapped as { type?: unknown }).type === "function" ? memo(counted) : counted,
  };
}

// Identifies the two forwarded functions in the dispatch variant.
const last = { dispatch: null as unknown, setFavorites: null as unknown };

export function trackIdentity(props: Record<string, unknown>) {
  const dispatchName = props.dispatch === last.dispatch ? "dispatchSame" : "dispatchNew";
  counts[dispatchName] = (counts[dispatchName] ?? 0) + 1;
  const setterName = props.setFavorites === last.setFavorites ? "setterSame" : "setterNew";
  counts[setterName] = (counts[setterName] ?? 0) + 1;
  last.dispatch = props.dispatch;
  last.setFavorites = props.setFavorites;
}

// Membership in ONE LIST: includes scans from the start, so every forward read is a comparison.
// Counts exactly what the scan does (SameValueZero for numbers = ===).
export function scanFor(list: number[], id: number): boolean {
  for (let i = 0; i < list.length; i++) {
    counts.comparisons = (counts.comparisons ?? 0) + 1;
    if (list[i] === id) return true;
  }
  return false;
}

// Membership in ONE SET: one hit in the hash table, no scan at all.
export function has(set: Set<number>, id: number): boolean {
  counts.hasCalls = (counts.hasCalls ?? 0) + 1;
  return set.has(id);
}

// A Set that is rebuilt on every render costs the scan it saves. Count that too.
export function buildSet(list: number[]): Set<number> {
  counts.setBuilds = (counts.setBuilds ?? 0) + 1;
  counts.setInserts = (counts.setInserts ?? 0) + list.length;
  return new Set(list);
}

// The values actually passed to the card, so the columns can be proven equal.
export const cardProps: string[] = [];

export function noteCard(id: number, favorite: boolean, loaned: boolean) {
  cardProps.push(`${id}:${favorite ? "F" : "-"}${loaned ? "L" : "-"}`);
}

// Column 7: the Sets live in state, so the build moves to the WRITE. Count that separately,
// otherwise it looks like nothing is built at all.
type Setter<T> = (updater: (previous: T) => T) => void;

// Builds that happen at WRITE time, not at render time.
export function writeSet(list: number[]): Set<number> {
  counts.writeBuilds = (counts.writeBuilds ?? 0) + 1;
  counts.writeInserts = (counts.writeInserts ?? 0) + list.length;
  return new Set(list);
}

export function toggleSet(set: Setter<Set<number>>, id: number) {
  set((previous) => {
    const next = writeSet(Array.from(previous));
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
}
