// App that renders the deep Set variant. `memory` picks the branch: build every render or useMemo.
import { useEffect, useMemo, useReducer, useState } from "react";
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
import { ThingsDeep, ThingsDeepMemo } from "./ThingsDeep.tsx";
import type { Filter as FilterTyp, FetchState } from "../../types.ts";

type Props = { memory: "new" | "memo" | "chain"; startFavorites?: number[] };

export default function AppDeep({ memory, startFavorites = [] }: Props) {
  const [favorites, setFavorites] = useState<number[]>(() => startFavorites);
  const [loans, dispatch] = useReducer(loanReducer, []);
  const [filter, setFilter] = useState<FilterTyp>(emptyFilter);
  const [fetchState, setFetchState] = useState<FetchState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  // The 6b probe: something no thing listens to. Same button as in column 9.
  const [tick, setTick] = useState(0);
  // Hooks before conditional returns: this must not live in content().
  const loanedIdsChained = useMemo(() => loans.map((l) => l.thing.id), [loans]);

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
    // Two versions of the same data, to see the identity from above: a new array every render,
    // one that remembers itself between changes to `loans`.
    const loanedNew = loans.map((l) => l.thing.id);
    const loanedChained = loanedIdsChained;
    const list = {
      things: visible,
      favorites,
      loanedIds: memory === "chain" ? loanedChained : loanedNew,
      dispatch,
      setFavorites,
    };
    return (
      <>
        <Filter filter={filter} onChange={setFilter} />
        <p className="count" aria-live="polite">
          Showing {visible.length} of {fetchState.things.length} things
        </p>
        <Button onClick={() => setTick((t) => t + 1)}>Untouched {tick}</Button>
        {visible.length === 0 ? (
          <p>No things match your filters.</p>
        ) : memory === "new" ? (
          <ThingsDeep {...list} />
        ) : (
          <ThingsDeepMemo {...list} />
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
