// Column 7: the Sets LIVE in state. Nothing derives them at render time, so nothing is built per render.
// The build moves to the click. The question is what it costs and whether the renders get fewer.
import { useEffect, useReducer, useState } from "react";
import Layout from "../../components/Layout.tsx";
import Filter from "../../components/Filter.tsx";
import Card from "../../components/Card.tsx";
import Loading from "../../components/Loading.tsx";
import LoanList from "../../components/LoanList.tsx";
import ErrorMessage from "../../components/ErrorMessage.tsx";
import { fetchThings } from "../../hooks/useThings.ts";
import { loanReducer } from "../../utils/loanReducer.ts";
import { filterThings, emptyFilter } from "../../utils/filter.ts";
import { writeSet } from "../counter.ts";
import ThingsNat from "./ThingsNat.tsx";
import type { Filter as FilterTyp, FetchState, Loan, LoanAction } from "../../types.ts";

// A state pair: the list LoanList renders, and the set the cards ask.
type LoanState = { loans: Loan[]; loaned: Set<number> };

// The same reducer as in the app, but the Set comes along in every new state.
function loansWithSet(state: LoanState, action: LoanAction): LoanState {
  const loans = loanReducer(state.loans, action);
  // The reducer answered with the same reference: nothing happened, the Set stays untouched.
  if (loans === state.loans) return state;
  return { loans, loaned: writeSet(loans.map((l) => l.thing.id)) };
}

export default function AppSetState({ startFavorites = [] }: { startFavorites?: number[] }) {
  const [favorites, setFavorites] = useState<Set<number>>(() => new Set(startFavorites));
  const [loanState, dispatch] = useReducer(loansWithSet, { loans: [], loaned: new Set<number>() });
  const { loans, loaned } = loanState;
  const [filter, setFilter] = useState<FilterTyp>(emptyFilter);
  const [fetchState, setFetchState] = useState<FetchState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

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
    const visible = filterThings(fetchState.things, filter);
    return (
      <>
        <Filter filter={filter} onChange={setFilter} />
        <p className="count" aria-live="polite">
          Showing {visible.length} of {fetchState.things.length} things
        </p>
        {visible.length === 0 ? (
          <p>No things match your filters.</p>
        ) : (
          <ThingsNat
            things={visible}
            favorites={favorites}
            loaned={loaned}
            dispatch={dispatch}
            setFavorites={setFavorites}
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
