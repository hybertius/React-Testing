// Card that gets the Set itself as a prop and does the lookup inside itself.
// The point: the prop is now an object whose identity decides whether memo holds.
import { memo } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import { toggleFavorite } from "../../utils/favorites.ts";
import { formatPrice } from "../../utils/format.ts";
import { has } from "../counter.ts";
import StatusBadge from "../../components/StatusBadge.tsx";
import Button from "../../components/Button.tsx";
import styles from "../../components/ThingKort.module.css";

type Props = {
  thing: Thing;
  favorites: Set<number>;
  loaned: Set<number>;
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<number[]>>;
};

function ThingKortDeep({ thing, favorites, loaned, dispatch, setFavorites }: Props) {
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
        onClick={() => setFavorites((previous) => toggleFavorite(previous, thing.id))}
      >
        {favorite ? "♥" : "♡"}
      </Button>
    </article>
  );
}

export default memo(ThingKortDeep);
