import type { AiAnswers } from "../../types";
import {
  autoSelectAllVisibleQuestions,
  getQuestionBlockText,
  isQuestionAnswered,
} from "./AnswerSelector";

/** What auto-complete should do on the current page once answers are applied. */
export type AutoRunStep =
  /** Every question here is answered and there are more pages: go on. */
  | { kind: "next" }
  /** This is the last page. The attempt is left for the user to finish. */
  | { kind: "done" }
  /** Some questions are still unanswered: stop so the user can fill them in. */
  | { kind: "paused"; unanswered: number[] }
  /** No quiz questions or no Next button: nothing to auto-complete here. */
  | { kind: "no-questions" };

function nextButton(): HTMLInputElement | HTMLButtonElement | null {
  return document.querySelector<HTMLInputElement | HTMLButtonElement>(
    '#responseform [name="next"], #mod_quiz-next-nav',
  );
}

/** Moodle sets the hidden `nextpage` field to -1 on the last page of an attempt. */
export function isLastQuizPage(): boolean {
  const nextPage = document.querySelector<HTMLInputElement>(
    '#responseform input[name="nextpage"], input[name="nextpage"]',
  );
  return nextPage?.value === "-1";
}

/** Numbers of the questions on this page that still have no answer. */
export function getUnansweredQuestionNumbers(): number[] {
  const unanswered: number[] = [];
  document.querySelectorAll(".que").forEach((block, idx) => {
    // Description items have text but nothing to answer
    if (block.classList.contains("description")) return;
    if (getQuestionBlockText(block) === null) return;
    if (isQuestionAnswered(block)) return;
    const qno = block.querySelector(".qno")?.textContent?.trim();
    unanswered.push(qno && /^\d+$/.test(qno) ? Number(qno) : idx + 1);
  });
  return unanswered;
}

/**
 * Applies the imported answers to the current page (keeping what the user
 * picked by hand) and decides whether auto-complete may move on.
 */
export function runAutoRunStep(answers: AiAnswers): AutoRunStep {
  if (document.querySelectorAll(".que").length === 0 || !nextButton()) {
    return { kind: "no-questions" };
  }

  autoSelectAllVisibleQuestions(answers, { onlyUnanswered: true });

  const unanswered = getUnansweredQuestionNumbers();
  if (unanswered.length > 0) return { kind: "paused", unanswered };
  if (isLastQuizPage()) return { kind: "done" };
  return { kind: "next" };
}

/** Submits the page through Moodle's own Next button, which saves the answers. */
export function goToNextQuizPage(): boolean {
  const button = nextButton();
  if (!button || isLastQuizPage()) return false;
  button.click();
  return true;
}

/** 1-based current page and page count of the attempt, from Moodle's navigation block. */
export function getQuizPageProgress(): {
  current: number;
  total: number;
} | null {
  const thisPage = document.querySelector<HTMLInputElement>(
    'input[name="thispage"]',
  );
  const pages = Array.from(
    document.querySelectorAll<HTMLElement>(".qnbutton[data-quiz-page]"),
  )
    .map((el) => Number(el.dataset.quizPage))
    .filter((n) => Number.isFinite(n));
  if (!thisPage || pages.length === 0) return null;
  const current = Number(thisPage.value);
  if (!Number.isFinite(current)) return null;
  return { current: current + 1, total: Math.max(...pages) + 1 };
}
