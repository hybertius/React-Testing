// Column 9 card: only values and a STEADY function. Narrow authority does not have to cost identity.
import { memo } from "react";
import type { Dispatch } from "react";
import type { LoanAction, Thing } from "../../types.ts";
import { formatPrice } from "../../utils/format.ts";
import StatusBadge from "../../components/StatusBadge.tsx";
import Button from "../../components/Button.tsx";
import styles from "../../components/ThingKort.module.css";

type Props = {
  thing: Thing;
  favorite: boolean;
  loaned: boolean;
  dispatch: Dispatch<LoanAction>;
  toggle: (id: number) => void;
};

function ThingKortList({ thing, favorite, loaned, dispatch, toggle }: Props) {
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
        onClick={() => toggle(thing.id)}
      >
        {favorite ? "♥" : "♡"}
      </Button>
    </article>
  );
}

export default memo(ThingKortList);
