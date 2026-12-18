import styles from "./StatusBadge.module.css";

const states = {
  yes: { className: styles.available, text: "Available" },
  no: { className: styles.loaned, text: "Loaned" },
};

export default function StatusBadge({ available }: { available: boolean }) {
  const state = available ? states.yes : states.no;
  return <span className={`${styles.badge} ${state.className}`}>{state.text}</span>;
}
