// Variant copy of ThingKort: the card builds its action ITSELF.
// The props are only values (thing, favorite, loaned) and two stable functions (dispatch, setFavorites)
// – both give React an identity that never changes, so no useCallback is needed at all.
import { memo } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import { toggleFavorite } from "../../utils/favorites.ts";
import { formatPrice } from "../../utils/format.ts";
import StatusBadge from "../../components/StatusBadge.tsx";
import Button from "../../components/Button.tsx";
import styles from "../../components/ThingKort.module.css";

type Props = {
  thing: Thing;
  favorite: boolean;
  loaned: boolean;
  dispatch: Dispatch<LoanAction>;
  setFavorites: Dispatch<SetStateAction<number[]>>;
};

function ThingKortVariant({ thing, favorite, loaned, dispatch, setFavorites }: Props) {
  return (
    <article className={styles.card}>
      <div className={styles.image} aria-hidden="true">
        {thing.emoji}
      </div>
      <h3>{thing.name}</h3>
      <p className={styles.category}>{thing.category}</p>
      <p className={styles.price}>{formatPrice(thing.pricePerDay)} per day</p>
      <StatusBadge available={thing.available} />
      <Button disabled={!thing.available || loaned} onClick={() => dispatch({ type: "add", thing })}>
        {loaned ? "In your list" : "Borrow"}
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

export default memo(ThingKortVariant);
