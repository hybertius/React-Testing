// The list builds NOTHING: the Sets are already built, up in state.
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import ThingKortNat from "./ThingKortNat.tsx";

type Props = {
  things: Thing[];
  favorites: Set<number>;
  loaned: Set<number>;
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<Set<number>>>;
};

export default function ThingsNat({ things, favorites, loaned, dispatch, setFavorites }: Props) {
  if (things.length === 0) {
    return <p>No things yet.</p>;
  }

  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => (
          <ThingKortNat
            key={thing.id}
            thing={thing}
            favorites={favorites}
            loaned={loaned}
            dispatch={dispatch}
            setFavorites={setFavorites}
          />
        ))}
      </div>
    </section>
  );
}
