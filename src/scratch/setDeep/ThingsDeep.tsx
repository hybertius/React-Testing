// Two branches, same card: one builds the Set on every render, one remembers it.
import { useMemo } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import ThingKortDeep from "./ThingKortDeep.tsx";
import { buildSet } from "../counter.ts";

type Props = {
  things: Thing[];
  favorites: number[];
  loanedIds: number[];
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<number[]>>;
};

function Cards({ things, favorites, loanedIds, dispatch, setFavorites }: Props, ff: Set<number>, ll: Set<number>) {
  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => (
          <ThingKortDeep
            key={thing.id}
            thing={thing}
            favorites={ff}
            loaned={ll}
            dispatch={dispatch}
            setFavorites={setFavorites}
          />
        ))}
      </div>
    </section>
  );
}

// Branch 1: new Set every render. New identity downwards, every time.
export function ThingsDeep(props: Props) {
  if (props.things.length === 0) return <p>No things yet.</p>;
  return Cards(props, buildSet(props.favorites), buildSet(props.loanedIds));
}

// Branch 2: the same Set as long as the input is untouched.
export function ThingsDeepMemo(props: Props) {
  const favoriteSet = useMemo(() => buildSet(props.favorites), [props.favorites]);
  const loanedSet = useMemo(() => buildSet(props.loanedIds), [props.loanedIds]);
  if (props.things.length === 0) return <p>No things yet.</p>;
  return Cards(props, favoriteSet, loanedSet);
}
