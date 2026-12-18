import type { Thing } from "../types.ts";
import ThingKort from "./ThingKort.tsx";

type ThingsProps = {
  things: Thing[];
  favorites: number[];
  loanedIds: number[];
  onBorrow: (thing: Thing) => void;
  onToggleFavorite: (id: number) => void;
};

export default function Things({ things, favorites, loanedIds, onBorrow, onToggleFavorite }: ThingsProps) {
  if (things.length === 0) {
    return <p>No things yet.</p>;
  }

  const favoriteIds = new Set(favorites);
  const borrowedIds = new Set(loanedIds);

  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => (
          <ThingKort
            key={thing.id}
            thing={thing}
            favorite={favoriteIds.has(thing.id)}
            loaned={borrowedIds.has(thing.id)}
            onBorrow={onBorrow}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </section>
  );
}
