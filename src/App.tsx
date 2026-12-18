import { useCallback, useMemo, useState } from "react";
import Layout from "./components/Layout.tsx";
import Things from "./components/Things.tsx";
import Filter from "./components/Filter.tsx";
import Card from "./components/Card.tsx";
import Loading from "./components/Loading.tsx";
import LoanList from "./components/LoanList.tsx";
import ErrorMessage from "./components/ErrorMessage.tsx";
import { useThings } from "./hooks/useThings.ts";
import { useLoans } from "./hooks/useLoans.ts";
import { toggleFavorite } from "./utils/favorites.ts";
import { filterThings, emptyFilter } from "./utils/filter.ts";
import type { Filter as FilterType, Thing } from "./types.ts";

export default function App() {
  const { state: fetchState, retry } = useThings();
  const { loans, loanedIds, dispatch } = useLoans();
  const [favorites, setFavorites] = useState<number[]>([]);
  const [filter, setFilter] = useState<FilterType>(emptyFilter);

  const toggle = useCallback(
    (id: number) => setFavorites((previous) => toggleFavorite(previous, id)),
    [],
  );
  const borrow = useCallback((thing: Thing) => dispatch({ type: "add", thing }), [dispatch]);

  const visible = useMemo(
    () => (fetchState.status === "ready" ? filterThings(fetchState.things, filter) : []),
    [fetchState, filter],
  );

  return (
    <Layout favoriteCount={favorites.length}>
      {fetchState.status === "loading" && <Loading />}
      {fetchState.status === "error" && <ErrorMessage message={fetchState.message} onTryAgain={retry} />}
      {fetchState.status === "ready" && (
        <>
          <Filter filter={filter} onChange={setFilter} />
          <p className="count" aria-live="polite">
            Showing {visible.length} of {fetchState.things.length} things
          </p>
          {visible.length === 0 ? (
            <p>No things match your filters.</p>
          ) : (
            <Things
              things={visible}
              favorites={favorites}
              loanedIds={loanedIds}
              onBorrow={borrow}
              onToggleFavorite={toggle}
            />
          )}
        </>
      )}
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
