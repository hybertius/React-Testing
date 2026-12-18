// Measurement copy of ThingsVariant, unchanged except the membership test: arrays with a counted scan.
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import ThingKortVariant from "../dispatchVariant/ThingKortVariant.tsx";
import { scanFor, noteCard } from "../counter.ts";

type Props = {
  things: Thing[];
  favorites: number[];
  loanedIds: number[];
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<number[]>>;
};

export default function ThingsArrays({ things, favorites, loanedIds, dispatch, setFavorites }: Props) {
  if (things.length === 0) {
    return <p>No things yet.</p>;
  }

  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => {
          const favorite = scanFor(favorites, thing.id);
          const loaned = scanFor(loanedIds, thing.id);
          noteCard(thing.id, favorite, loaned);
          return (
            <ThingKortVariant
              key={thing.id}
              thing={thing}
              favorite={favorite}
              loaned={loaned}
              dispatch={dispatch}
              setFavorites={setFavorites}
            />
          );
        })}
      </div>
    </section>
  );
}
