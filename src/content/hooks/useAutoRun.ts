import { useCallback, useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStore } from "../store/useStore";
import { goToNextQuizPage, runAutoRunStep } from "../utils/autoRun";

/** Long enough to see what got selected, short enough not to feel slow. */
const STEP_DELAY_MS = 900;

/**
 * Drives auto-complete: on every page load while it is running, applies the
 * imported answers and presses Next. Stops on the last page, on a question it
 * can't answer, or when the user stops it.
 */
export function useAutoRun() {
  const { aiAnswers, autoRunStatus, setAutoRunStatus, setAutoRunNotice } =
    useStore(
      useShallow((s) => ({
        aiAnswers: s.aiAnswers,
        autoRunStatus: s.autoRunStatus,
        setAutoRunStatus: s.setAutoRunStatus,
        setAutoRunNotice: s.setAutoRunNotice,
      })),
    );

  useEffect(() => {
    if (autoRunStatus !== "running" || !aiAnswers) return;

    const timer = setTimeout(() => {
      const step = runAutoRunStep(aiAnswers);
      // Status stays "running" so the next page picks up where this one left off
      if (step.kind === "next" && goToNextQuizPage()) return;
      setAutoRunStatus("off");
      setAutoRunNotice(step.kind === "next" ? { kind: "done" } : step);
    }, STEP_DELAY_MS);

    return () => clearTimeout(timer);
  }, [autoRunStatus, aiAnswers, setAutoRunStatus, setAutoRunNotice]);

  const startAutoRun = useCallback(() => {
    setAutoRunNotice(null);
    setAutoRunStatus("running");
  }, [setAutoRunNotice, setAutoRunStatus]);

  const stopAutoRun = useCallback(() => {
    setAutoRunStatus("off");
    setAutoRunNotice({ kind: "stopped" });
  }, [setAutoRunNotice, setAutoRunStatus]);

  const declineAutoRun = useCallback(() => {
    setAutoRunStatus("off");
  }, [setAutoRunStatus]);

  const dismissNotice = useCallback(() => {
    setAutoRunNotice(null);
  }, [setAutoRunNotice]);

  return { startAutoRun, stopAutoRun, declineAutoRun, dismissNotice };
}
