// Variant copy of App: NO useCallback anywhere.
// The two stable functions React already gives us (dispatch, setFavorites) are passed straight through.
// Nothing to forget in a dependency list, because no callbacks of our own are created.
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
import ThingsVariant from "./ThingsVariant.tsx";
import type { Filter as FilterTyp, FetchState } from "../../types.ts";

export default function AppVariant() {
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loans, dispatch] = useReducer(loanReducer, []);
  const [filter, setFilter] = useState<FilterTyp>(emptyFilter);
  const [fetchState, setFetchState] = useState<FetchState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchThings(controller.signal)
      .then((things) => setFetchState({ status: "ready", things }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const message = err instanceof Error ? err.message : "Something went wrong";
        setFetchState({ status: "error", message });
      });

    return () => controller.abort();
  }, [attempt]);

  function tryAgain() {
    setFetchState({ status: "loading" });
    setAttempt(attempt + 1);
  }

  function content() {
    if (fetchState.status === "loading") return <Loading />;
    if (fetchState.status === "error") {
      return <ErrorMessage message={fetchState.message} onTryAgain={tryAgain} />;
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
          <ThingsVariant
            things={visible}
            favorites={favorites}
            loanedIds={loans.map((l) => l.thing.id)}
            dispatch={dispatch}
            setFavorites={setFavorites}
          />
        )}
      </>
    );
  }

  return (
    <Layout favoriteCount={favorites.length}>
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
