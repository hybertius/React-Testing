import { memo } from "react";
import type { Thing } from "../types.ts";
import { formatPrice } from "../utils/format.ts";
import StatusBadge from "./StatusBadge.tsx";
import Button from "./Button.tsx";
import styles from "./ThingKort.module.css";

type ThingKortProps = {
  thing: Thing;
  favorite: boolean;
  loaned: boolean;
  onBorrow: (thing: Thing) => void;
  onToggleFavorite: (id: number) => void;
};

function ThingKort({ thing, favorite, loaned, onBorrow, onToggleFavorite }: ThingKortProps) {
  return (
    <article className={styles.card}>
      <div className={styles.image} aria-hidden="true">
        {thing.emoji}
      </div>
      <h3>{thing.name}</h3>
      <p className={styles.category}>{thing.category}</p>
      <p className={styles.price}>{formatPrice(thing.pricePerDay)} per day</p>
      <StatusBadge available={thing.available} />
      <Button disabled={!thing.available || loaned} onClick={() => onBorrow(thing)}>
        {loaned ? "In your list" : "Borrow"}
      </Button>
      <Button
        variant="secondary"
        pressed={favorite}
        label={`Favorite: ${thing.name}`}
        onClick={() => onToggleFavorite(thing.id)}
      >
        {favorite ? "♥" : "♡"}
      </Button>
    </article>
  );
}

export default memo(ThingKort);
