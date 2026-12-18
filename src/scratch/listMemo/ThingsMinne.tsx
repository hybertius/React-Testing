// The list itself is memoised. If it holds, not even the 500 booleans computed here get rendered,
// and no 500 elements are created. That is the floor question: is the cost the framework's or ours?
import { memo } from "react";
import type { Dispatch } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import { has } from "../counter.ts";
import ThingKortList from "./ThingKortList.tsx";

type Props = {
  things: Thing[];
  favorites: Set<number>;
  loaned: Set<number>;
  dispatch: Dispatch<LoanAction>;
  toggle: (id: number) => void;
};

function ThingsMinne({ things, favorites, loaned, dispatch, toggle }: Props) {
  if (things.length === 0) {
    return <p>No things yet.</p>;
  }

  return (
    <section id="things" aria-labelledby="things-title">
      <h2 id="things-title">Things to borrow</h2>
      <div className="things">
        {things.map((thing) => (
          <ThingKortList
            key={thing.id}
            thing={thing}
            favorite={has(favorites, thing.id)}
            loaned={has(loaned, thing.id)}
            dispatch={dispatch}
            toggle={toggle}
          />
        ))}
      </div>
    </section>
  );
}

export default memo(ThingsMinne);
