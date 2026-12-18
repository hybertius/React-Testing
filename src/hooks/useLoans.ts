import { useMemo, useReducer } from "react";
import { loanReducer } from "../utils/loanReducer.ts";

export function useLoans() {
  const [loans, dispatch] = useReducer(loanReducer, []);
  const loanedIds = useMemo(() => loans.map((loan) => loan.thing.id), [loans]);
  return { loans, loanedIds, dispatch };
}
