import Card from "./Card.tsx";
import Button from "./Button.tsx";
import { formatPrice } from "../utils/format.ts";
import { MAX_DAYS, MIN_DAYS, totalSum } from "../utils/loanReducer.ts";
import type { Loan, LoanAction } from "../types.ts";

type LoanListProps = {
  loans: Loan[];
  dispatch: (action: LoanAction) => void;
};

export default function LoanList({ loans, dispatch }: LoanListProps) {
  if (loans.length === 0) {
    return (
      <Card title="My loans">
        <p>You haven't borrowed anything yet.</p>
      </Card>
    );
  }

  return (
    <Card title="My loans">
      <ul className="loans">
        {loans.map(({ thing, days }) => (
          <li key={thing.id}>
            <span className="loans__name">{thing.name}</span>
            <Button
              label={`Fewer days: ${thing.name}`}
              disabled={days <= MIN_DAYS}
              onClick={() => dispatch({ type: "changeDays", id: thing.id, days: days - 1 })}
            >
              −
            </Button>
            <span>{days} days</span>
            <Button
              label={`More days: ${thing.name}`}
              disabled={days >= MAX_DAYS}
              onClick={() => dispatch({ type: "changeDays", id: thing.id, days: days + 1 })}
            >
              +
            </Button>
            <span className="loans__total">{formatPrice(thing.pricePerDay * days)}</span>
            <Button label={`Remove: ${thing.name}`} onClick={() => dispatch({ type: "remove", id: thing.id })}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <p>
        <strong>Total: {formatPrice(totalSum(loans))}</strong>
      </p>
      <Button onClick={() => dispatch({ type: "clear" })}>Clear the list</Button>
    </Card>
  );
}
