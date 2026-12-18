import type { ReactNode } from "react";
import styles from "./Button.module.css";

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  onClick?: () => void;
  pressed?: boolean;
  label?: string;
};

const variantClass = { primary: styles.primary, secondary: styles.secondary };

export default function Button({
  children,
  variant = "primary",
  disabled = false,
  onClick,
  pressed,
  label,
}: ButtonProps) {
  const className = [styles.button, variantClass[variant]].join(" ");
  return (
    <button
      type="button"
      className={className}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
    >
      {children}
    </button>
  );
}
