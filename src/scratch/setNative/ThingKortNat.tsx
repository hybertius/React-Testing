// Column 7 card: takes Sets straight down and puts back a Set. Nothing is built here.
import { memo } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import { formatPrice } from "../../utils/format.ts";
import { has, toggleSet } from "../counter.ts";
import StatusBadge from "../../components/StatusBadge.tsx";
import Button from "../../components/Button.tsx";
import styles from "../../components/ThingKort.module.css";

type Props = {
  thing: Thing;
  favorites: Set<number>;
  loaned: Set<number>;
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<Set<number>>>;
};

function ThingKortNat({ thing, favorites, loaned, dispatch, setFavorites }: Props) {
  const favorite = has(favorites, thing.id);
  const isLoaned = has(loaned, thing.id);

  return (
    <article className={styles.card}>
      <div className={styles.image} aria-hidden="true">
        {thing.emoji}
      </div>
      <h3>{thing.name}</h3>
      <p className={styles.category}>{thing.category}</p>
      <p className={styles.price}>{formatPrice(thing.pricePerDay)} per day</p>
      <StatusBadge available={thing.available} />
      <Button disabled={!thing.available || isLoaned} onClick={() => dispatch({ type: "add", thing })}>
        {isLoaned ? "In your list" : "Borrow"}
      </Button>
      <Button
        variant="secondary"
        pressed={favorite}
        label={`Favorite: ${thing.name}`}
        // No callback of its own: setFavorites is React's own, stable by construction.
        // The write itself (new Set, add or remove) happens at the click, not at render time.
        onClick={() => toggleSet(setFavorites, thing.id)}
      >
        {favorite ? "♥" : "♡"}
      </Button>
    </article>
  );
}

export default memo(ThingKortNat);
