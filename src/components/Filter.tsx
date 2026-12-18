import type { FormEvent } from "react";
import type { Filter as FilterType, Category } from "../types.ts";
import { categories } from "../data/categories.ts";
import { emptyFilter } from "../utils/filter.ts";

type FilterProps = {
  filter: FilterType;
  onChange: (next: FilterType) => void;
};

const categoryOptions: readonly (Category | "All")[] = ["All", ...categories];

function parsePrice(value: string): number | null {
  return value === "" ? null : Number(value);
}

export default function Filter({ filter, onChange }: FilterProps) {
  const update = (patch: Partial<FilterType>) => onChange({ ...filter, ...patch });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form className="filter" aria-label="Filter things" onSubmit={handleSubmit}>
      <label>
        Search
        <input type="text" value={filter.search} onChange={(e) => update({ search: e.target.value })} />
      </label>
      <label>
        Category
        <select value={filter.category} onChange={(e) => update({ category: e.target.value as Category | "All" })}>
          {categoryOptions.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>
      <label>
        Max price per day
        <input
          type="number"
          min={0}
          value={filter.maxPrice ?? ""}
          onChange={(e) => update({ maxPrice: parsePrice(e.target.value) })}
        />
      </label>
      <label className="filter__check">
        <input
          type="checkbox"
          checked={filter.onlyAvailable}
          onChange={(e) => update({ onlyAvailable: e.target.checked })}
        />
        Only available
      </label>
      <button type="button" onClick={() => onChange(emptyFilter)}>
        Clear filter
      </button>
    </form>
  );
}
