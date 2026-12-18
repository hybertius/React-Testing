// Column 10: the mutation twin. Same column as 9 (listMemo), same list component —
// but `toggle` mutates the Set in place instead of building a new one.
// The identity survives the write. So does the memo. What does not survive is the truth.
import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import Layout from "../../components/Layout.tsx";
import Filter from "../../components/Filter.tsx";
import Card from "../../components/Card.tsx";
import Loading from "../../components/Loading.tsx";
import LoanList from "../../components/LoanList.tsx";
import ErrorMessage from "../../components/ErrorMessage.tsx";
import Button from "../../components/Button.tsx";
import { fetchThings } from "../../hooks/useThings.ts";
import { loanReducer } from "../../utils/loanReducer.ts";
import { filterThings, emptyFilter } from "../../utils/filter.ts";
import { writeSet } from "../counter.ts";
import ThingsMinne from "../listMemo/ThingsMinne.tsx";
import type { Filter as FilterTyp, FetchState, Loan, LoanAction } from "../../types.ts";

type Props = { startFavorites?: number[] };
type LoanState = { loans: Loan[]; loaned: Set<number> };

function loansWithSet(state: LoanState, action: LoanAction): LoanState {
  const loans = loanReducer(state.loans, action);
  if (loans === state.loans) return state;
  return { loans, loaned: writeSet(loans.map((l) => l.thing.id)) };
}

export default function AppMut({ startFavorites = [] }: Props) {
  const [favorites, setFavorites] = useState<Set<number>>(() => new Set(startFavorites));
  const [{ loans, loaned }, dispatch] = useReducer(loansWithSet, { loans: [], loaned: new Set<number>() });
  const [filter, setFilter] = useState<FilterTyp>(emptyFilter);
  const [fetchState, setFetchState] = useState<FetchState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchThings(controller.signal)
      .then((things) => setFetchState({ status: "ready", things }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setFetchState({ status: "error", message: err instanceof Error ? err.message : "Something went wrong" });
      });
    return () => controller.abort();
  }, [attempt]);

  // The same body as in column 9 — except that it writes into the Set it is given instead of copying.
  // Returns the same reference: React bails out, the memo sees no difference, the DOM stands still.
  const toggle = useCallback((id: number) => {
    setFavorites((previous) => {
      if (previous.has(id)) previous.delete(id);
      else previous.add(id);
      return previous;
    });
  }, []);

  const visible = useMemo(
    () => (fetchState.status === "ready" ? filterThings(fetchState.things, filter) : []),
    [fetchState, filter],
  );

  function content() {
    if (fetchState.status === "loading") return <Loading />;
    if (fetchState.status === "error") {
      return (
        <ErrorMessage
          message={fetchState.message}
          onTryAgain={() => {
            setFetchState({ status: "loading" });
            setAttempt((f) => f + 1);
          }}
        />
      );
    }
    return (
      <>
        <Filter filter={filter} onChange={setFilter} />
        <p className="count" aria-live="polite">
          Showing {visible.length} of {fetchState.things.length} things
        </p>
        <Button onClick={() => setTick((t) => t + 1)}>Untouched {tick}</Button>
        {visible.length === 0 ? (
          <p>No things match your filters.</p>
        ) : (
          <ThingsMinne
            things={visible}
            favorites={favorites}
            loaned={loaned}
            dispatch={dispatch}
            toggle={toggle}
          />
        )}
      </>
    );
  }

  return (
    <Layout favoriteCount={favorites.size}>
      {content()}
      <LoanList loans={loans} dispatch={dispatch} />
      <Card title="How it works">
        <ol>
          <li>Find a thing</li>
          <li>Press Borrow.</li>
          <li>Pick it up</li>
          <li>Use</li>
          <li>Return</li>
        </ol>
      </Card>
    </Layout>
  );
}
