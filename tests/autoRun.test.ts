import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getQuizPageProgress,
  goToNextQuizPage,
  runAutoRunStep,
} from "../src/content/utils/autoRun";

function question(no: number, text: string, options: string[]): string {
  const rows = options
    .map(
      (opt, i) => `
      <div class="r${i % 2}">
        <input type="radio" name="q${no}:answer" value="${i}" aria-labelledby="q${no}-l${i}">
        <div data-region="answer-label" id="q${no}-l${i}">
          <span class="answernumber">${String.fromCharCode(97 + i)}. </span>
          <div class="flex-fill">${opt}</div>
        </div>
      </div>`,
    )
    .join("");
  return `
    <div class="que multichoice" id="question-${no}">
      <div class="info"><span class="qno">${no}</span></div>
      <div class="formulation">
        <div class="qtext">${text}</div>
        <div class="answer">${rows}</div>
      </div>
    </div>`;
}

function renderPage(page: number, total: number, questions: string): void {
  const nav = Array.from(
    { length: total },
    (_, i) =>
      `<a class="qnbutton${i === page ? " thispage" : ""}" data-quiz-page="${i}"></a>`,
  ).join("");
  document.body.innerHTML = `
    <form id="responseform">
      ${questions}
      <input type="hidden" name="thispage" value="${page}">
      <input type="hidden" name="nextpage" value="${page === total - 1 ? -1 : page + 1}">
      <input type="submit" name="next" id="mod_quiz-next-nav" value="Next page">
    </form>
    <div id="mod_quiz_navblock">${nav}</div>`;
}

const answers = {
  "What is 2 + 2?": ["4"],
  "Capital of Ukraine?": ["Kyiv"],
};

describe("runAutoRunStep", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("answers the page and moves on when more pages follow", () => {
    renderPage(0, 3, question(1, "What is 2 + 2?", ["3", "4"]));

    expect(runAutoRunStep(answers)).toEqual({ kind: "next" });
    expect(
      document.querySelector<HTMLInputElement>('input[value="1"]')!.checked,
    ).toBe(true);
  });

  it("stops on the last page without finishing the attempt", () => {
    renderPage(2, 3, question(3, "Capital of Ukraine?", ["Kyiv", "Lviv"]));
    const submit = vi.fn((e: Event) => e.preventDefault());
    document.getElementById("responseform")!.addEventListener("submit", submit);

    expect(runAutoRunStep(answers)).toEqual({ kind: "done" });
    expect(goToNextQuizPage()).toBe(false);
    expect(submit).not.toHaveBeenCalled();
  });

  it("pauses on a question it has no answer for", () => {
    renderPage(
      1,
      3,
      question(2, "What is 2 + 2?", ["3", "4"]) +
        question(3, "Unknown question", ["x", "y"]),
    );

    expect(runAutoRunStep(answers)).toEqual({
      kind: "paused",
      unanswered: [3],
    });
  });

  it("keeps going when the user answered the missing question by hand", () => {
    renderPage(1, 3, question(3, "Unknown question", ["x", "y"]));
    document.querySelector<HTMLInputElement>('input[value="0"]')!.click();

    expect(runAutoRunStep(answers)).toEqual({ kind: "next" });
  });

  it("does nothing on a page that is not a quiz attempt", () => {
    document.body.innerHTML = "<p>Summary</p>";
    expect(runAutoRunStep(answers)).toEqual({ kind: "no-questions" });
  });
});

describe("goToNextQuizPage", () => {
  it("submits the form through the Next button", () => {
    renderPage(0, 2, question(1, "What is 2 + 2?", ["3", "4"]));
    let submitter: string | undefined;
    document.getElementById("responseform")!.addEventListener("submit", (e) => {
      e.preventDefault();
      submitter = (e.submitter as HTMLInputElement | null)?.name;
    });

    expect(goToNextQuizPage()).toBe(true);
    expect(submitter).toBe("next");
  });
});

describe("getQuizPageProgress", () => {
  it("reads the page number from Moodle's navigation", () => {
    renderPage(4, 10, question(5, "What is 2 + 2?", ["3", "4"]));
    expect(getQuizPageProgress()).toEqual({ current: 5, total: 10 });
  });
});
