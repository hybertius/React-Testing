// Variant copy of Things: forwards dispatch and setFavorites, no invented callbacks.
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import ThingKortVariant from "./ThingKortVariant.tsx";

type Props = {
  things: Thing[];
  favorites: number[];
  loanedIds: number[];
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<number[]>>;
};

export default function ThingsVariant({ things, favorites, loanedIds, dispatch, setFavorites }: Props) {
  if (things.length === 0) {
    return <p>No things yet.</p>;
  }

  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => (
          <ThingKortVariant
            key={thing.id}
            thing={thing}
            favorite={favorites.includes(thing.id)}
            loaned={loanedIds.includes(thing.id)}
            dispatch={dispatch}
            setFavorites={setFavorites}
          />
        ))}
      </div>
    </section>
  );
}
