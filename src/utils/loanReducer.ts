import type { Loan, LoanAction } from "../types.ts";

export const MIN_DAYS = 1;
export const MAX_DAYS = 14;

export function loanReducer(loans: Loan[], action: LoanAction): Loan[] {
  if (action.type === "add") {
    const { thing } = action;
    const alreadyBorrowed = loans.some((loan) => loan.thing.id === thing.id);
    return thing.available && !alreadyBorrowed ? [...loans, { thing, days: MIN_DAYS }] : loans;
  }
  if (action.type === "remove") {
    return loans.filter((loan) => loan.thing.id !== action.id);
  }
  if (action.type === "changeDays") {
    const days = Math.max(MIN_DAYS, Math.min(MAX_DAYS, action.days));
    return loans.map((loan) => (loan.thing.id === action.id ? { ...loan, days } : loan));
  }
  return [];
}

export function totalSum(loans: Loan[]): number {
  return loans.reduce((sum, loan) => sum + loan.thing.pricePerDay * loan.days, 0);
}
