import { useRef, useState } from "react";
import { ApiError } from "../../../services/apiClient";
import * as testService from "../services/testService";
import type { FinishedTest } from "../services/testService";

export interface SaveState {
  // "idle" until the test ends.
  status: "idle" | "saving" | "saved" | "failed";
  // Why the last try failed. Kept while trying again; null once saved.
  error: string | null;
  // Once saved: points up or down from the last test, or null if this was
  // the first.
  change: number | null;
}

// Saves a finished test, and keeps it so a failed save can be tried again.
// `save` and `retry` resolve to whether it worked.
export function useSaveTest(subjectSlug: string, setSlug: string) {
  const [state, setState] = useState<SaveState>({
    status: "idle",
    error: null,
    change: null,
  });
  const finishedTest = useRef<FinishedTest | null>(null);

  async function save(test: FinishedTest): Promise<boolean> {
    finishedTest.current = test;
    setState((s) => ({ ...s, status: "saving" }));
    try {
      const { change } = await testService.saveTest(subjectSlug, setSlug, test);
      setState({ status: "saved", error: null, change });
      return true;
    } catch (err) {
      setState({ status: "failed", error: errorMessage(err), change: null });
      return false;
    }
  }

  async function retry(): Promise<boolean> {
    if (finishedTest.current === null || state.status === "saving") {
      return false;
    }
    return save(finishedTest.current);
  }

  return { ...state, save, retry };
}

function errorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return "Something went wrong. Please try again.";
  }
  if (err.status === 401) {
    return "You've been logged out. Log in from another tab, then try again here.";
  }
  return err.message;
}
