import { useEffect, useState } from "react";
import type { FetchState, Thing } from "../types.ts";

export async function fetchThings(signal: AbortSignal): Promise<Thing[]> {
  const response = await fetch("/things.json", { signal });
  if (!response.ok) {
    throw new Error(`Could not fetch things (${response.status})`);
  }
  return (await response.json()) as Thing[];
}

export function useThings() {
  const [state, setState] = useState<FetchState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchThings(controller.signal)
      .then((things) => setState({ status: "ready", things }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        const message = error instanceof Error ? error.message : "Something went wrong";
        setState({ status: "error", message });
      });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  return { state, retry };
}
