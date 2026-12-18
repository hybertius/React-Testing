export type Category = "Tools" | "Games" | "Early Celebration" | "Plastic" | "D-Garden";

export type Thing = {
  id: number;
  name: string;
  category: Category;
  pricePerDay: number;
  emoji: string;
  available: boolean;
};

export type Filter = {
  search: string;
  category: Category | "All";
  onlyAvailable: boolean;
  maxPrice: number | null;
};

export type FetchState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; things: Thing[] };

export type Loan = { thing: Thing; days: number };

export type LoanAction =
  | { type: "add"; thing: Thing }
  | { type: "remove"; id: number }
  | { type: "changeDays"; id: number; days: number }
  | { type: "clear" };
