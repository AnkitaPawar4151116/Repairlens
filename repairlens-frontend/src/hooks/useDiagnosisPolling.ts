import { useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api";
import type { DiagnosisStatus } from "../lib/types";

const INTERVAL_MS = 2500;
const MAX_WAIT_MS = 4 * 60 * 1000; // never poll forever
const MAX_CONSECUTIVE_ERRORS = 4;

interface StatusReply {
  id: string;
  status: DiagnosisStatus;
  error: string | null;
}

/** Polls /status every 2.5 s. Stops on completed/failed, on timeout, after repeated errors, and on unmount. */
export function useDiagnosisPolling(id: string | undefined, enabled: boolean) {
  const [status, setStatus] = useState<DiagnosisStatus>("pending");
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!id || !enabled) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ctrl = new AbortController();
    const started = Date.now();
    let errors = 0;

    const tick = async () => {
      if (cancelled) return;
      if (Date.now() - started > MAX_WAIT_MS) {
        setTimedOut(true);
        return;
      }
      try {
        const r = await api.get<StatusReply>(`/api/diagnoses/${id}/status`, ctrl.signal);
        if (cancelled) return;
        errors = 0;
        setStatus(r.status);
        if (r.status === "completed") return;
        if (r.status === "failed") {
          setError(r.error ?? "The diagnosis failed.");
          return;
        }
      } catch (e) {
        if (cancelled || (e as Error).name === "AbortError") return;
        errors += 1;
        if (errors >= MAX_CONSECUTIVE_ERRORS) {
          setError(errorMessage(e));
          setStatus("failed");
          return;
        }
      }
      timer = setTimeout(tick, INTERVAL_MS);
    };
    tick();

    return () => {
      cancelled = true;
      ctrl.abort();
      if (timer) clearTimeout(timer);
    };
  }, [id, enabled]);

  return { status, error, timedOut };
}
