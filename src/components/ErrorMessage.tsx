import Button from "./Button.tsx";

export default function ErrorMessage({ message, onTryAgain }: { message: string; onTryAgain: () => void }) {
  return (
    <section role="alert">
      <p>{message}</p>
      <Button onClick={onTryAgain}>Try again</Button>
    </section>
  );
}
