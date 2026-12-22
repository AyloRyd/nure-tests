import React from "react";
import { FastForward, Loader2, Square, X } from "lucide-react";
import type { AutoRunStatus } from "../../core/storage";
import type { AutoRunNotice } from "../store/useStore";
import { getQuizPageProgress } from "../utils/autoRun";

interface AutoRunPanelProps {
  status: AutoRunStatus;
  notice: AutoRunNotice | null;
  answersCount: number;
  onStart: () => void;
  onStop: () => void;
  onDecline: () => void;
  onDismissNotice: () => void;
}

const primaryButton =
  "py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition active:scale-[0.98] cursor-pointer select-none flex items-center justify-center gap-1.5";
const secondaryButton =
  "py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition active:scale-[0.98] cursor-pointer select-none text-center";

function noticeView(notice: AutoRunNotice): {
  tone: string;
  text: React.ReactNode;
  resume?: string;
} {
  switch (notice.kind) {
    case "done":
      return {
        tone: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
        text: (
          <>
            ✓ Reached the last page. Check the answers and finish the attempt
            yourself.
          </>
        ),
      };
    case "paused":
      return {
        tone: "bg-amber-500/10 border-amber-500/20 text-amber-300",
        text: (
          <>
            Paused: no imported answer for{" "}
            <strong>{notice.unanswered.map((n) => `Q#${n}`).join(", ")}</strong>
            . Answer {notice.unanswered.length > 1 ? "them" : "it"} by hand,
            then continue.
          </>
        ),
        resume: "Continue",
      };
    case "stopped":
      return {
        tone: "bg-slate-800/40 border-slate-700/50 text-slate-300",
        text: <>Auto-complete stopped on this page.</>,
        resume: "Resume",
      };
    case "no-questions":
      return {
        tone: "bg-slate-800/40 border-slate-700/50 text-slate-300",
        text: <>No quiz page with a Next button here, nothing to complete.</>,
      };
  }
}

export const AutoRunPanel: React.FC<AutoRunPanelProps> = ({
  status,
  notice,
  answersCount,
  onStart,
  onStop,
  onDecline,
  onDismissNotice,
}) => {
  if (status === "offer") {
    return (
      <div className="shrink-0 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex flex-col gap-2.5 select-none">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-indigo-200">
            Auto-complete the whole test?
          </span>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            {answersCount} answers loaded. The extension fills in every page and
            presses Next for you. It stops on the last page, so you review and
            finish the attempt yourself, and pauses on a question it has no
            answer for.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={onStart} className={`flex-1 ${primaryButton}`}>
            <FastForward size={12} />
            Auto-complete test
          </button>
          <button onClick={onDecline} className={`flex-1 ${secondaryButton}`}>
            No, step by step
          </button>
        </div>
      </div>
    );
  }

  if (status === "running") {
    const progress = getQuizPageProgress();
    return (
      <div className="shrink-0 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-between gap-3 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <Loader2
            size={14}
            className="text-indigo-300 animate-spin shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-indigo-200">
              Auto-completing…
            </span>
            {progress && (
              <span className="text-[10px] text-slate-400">
                Page {progress.current} of {progress.total}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onStop}
          className="shrink-0 py-1.5 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-bold transition active:scale-[0.98] cursor-pointer flex items-center gap-1.5"
        >
          <Square size={10} fill="currentColor" />
          Stop
        </button>
      </div>
    );
  }

  if (notice) {
    const view = noticeView(notice);
    return (
      <div
        className={`shrink-0 p-2.5 rounded-lg border text-[10px] leading-relaxed flex items-center justify-between gap-2 ${view.tone}`}
      >
        <span>{view.text}</span>
        <div className="flex items-center gap-1 shrink-0">
          {view.resume && (
            <button
              onClick={onStart}
              className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 font-bold cursor-pointer flex items-center gap-1"
            >
              <FastForward size={11} />
              {view.resume}
            </button>
          )}
          <button
            onClick={onDismissNotice}
            title="Dismiss"
            className="w-6 h-6 rounded-md hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X size={12} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={onStart}
      className="shrink-0 w-full py-2 px-3 rounded-lg bg-[#0a1024] hover:bg-indigo-600/20 border border-slate-800/80 hover:border-indigo-500/40 text-indigo-300 text-[11px] font-bold transition active:scale-[0.99] cursor-pointer select-none flex items-center justify-center gap-1.5"
    >
      <FastForward size={13} />
      Auto-complete the rest of the test
    </button>
  );
};
