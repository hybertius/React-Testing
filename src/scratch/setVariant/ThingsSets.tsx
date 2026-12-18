// Same card, same props, different calculation: Set instead of scan.
// Sets are built HERE, inside the component, so the build lands in the column and is not hidden in App.
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import ThingKortVariant from "../dispatchVariant/ThingKortVariant.tsx";
import { buildSet, has, noteCard } from "../counter.ts";

type Props = {
  things: Thing[];
  favorites: number[];
  loanedIds: number[];
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<number[]>>;
};

export default function ThingsSets({ things, favorites, loanedIds, dispatch, setFavorites }: Props) {
  if (things.length === 0) {
    return <p>No things yet.</p>;
  }

  const favoriteSet = buildSet(favorites);
  const loanedSet = buildSet(loanedIds);

  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => {
          const favorite = has(favoriteSet, thing.id);
          const loaned = has(loanedSet, thing.id);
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
