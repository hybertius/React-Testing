import type { Filter, Thing } from "../types.ts";

export const emptyFilter: Filter = {
  search: "",
  category: "All",
  onlyAvailable: false,
  maxPrice: null,
};

function passes(thing: Thing, filter: Filter, needle: string): boolean {
  if (needle !== "" && !thing.name.toLowerCase().includes(needle)) return false;
  if (filter.category !== "All" && thing.category !== filter.category) return false;
  if (filter.onlyAvailable && !thing.available) return false;
  if (filter.maxPrice !== null && thing.pricePerDay > filter.maxPrice) return false;
  return true;
}

export function filterThings(things: Thing[], filter: Filter): Thing[] {
  const needle = filter.search.trim().toLowerCase();
  return things.filter((thing) => passes(thing, filter, needle));
}
