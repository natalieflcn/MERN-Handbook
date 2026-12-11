import { describe, expect, it } from "vitest";
import type { Grade } from "../study/leitner/leitner";
import type { MockSubject as Subject } from "../study/data/mockStudyData";
import type { StudySessionRecord } from "../study/data/studyHistory";
import type { TestSessionRecord } from "../test/data/testHistory";
import {
  getMasteredSets,
  getNeedsReview,
  getOverview,
  getSubjectScores,
  getTestedSets,
} from "./scores";

// A subject whose sets are named by id; cards don't matter here.
function subject(id: string, setIds: string[]): Subject {
  return {
    id,
    name: id.toUpperCase(),
    description: "",
    sets: setIds.map((setId) => ({
      id: setId,
      name: `${setId} set`,
      description: "",
      cards: [],
    })),
  };
}

// A test on `setId` ending at `endedAt`, one response per grade (0 = expired).
function test(
  subjectId: string,
  setId: string,
  endedAt: number,
  grades: (Grade | 0)[],
): TestSessionRecord {
  return {
    id: `${setId}-${endedAt}`,
    subjectId,
    setId,
    timerSeconds: 30,
    startedAt: endedAt - 60_000,
    endedAt,
    responses: grades.map((g, i) => ({
      cardId: `c${i}`,
      question: "Q",
      answer: "A",
      grade: g === 0 ? 1 : g,
      expired: g === 0,
      clockMs: 5_000,
    })),
  };
}

// A study session on `setId` ending at `endedAt`.
function study(subjectId: string, setId: string, endedAt: number): StudySessionRecord {
  return { id: `study-${setId}-${endedAt}`, subjectId, setId, startedAt: endedAt - 60_000, endedAt, cardCount: 2 };
}

const subjects = [
  subject("js", ["scope", "closures", "async"]),
  subject("react", ["hooks", "rendering"]),
  subject("sql", ["joins"]), // never tested
];

// Newest first, like getTestHistory.
const tests = [
  test("react", "hooks", 6_000, [2, 1]), // 50%
  test("js", "scope", 5_000, [4, 4]), // 100%
  test("js", "closures", 4_000, [1, 0]), // 20%
  test("js", "scope", 3_000, [3, 2]), // 70%
  test("react", "hooks", 2_000, [4]), // 100%
  test("gone", "deleted", 1_000, [4]), // content that no longer exists
];

// Newest first, like getStudyHistory.
const studySessions = [
  study("react", "hooks", 7_000),
  study("js", "scope", 4_500),
  study("js", "scope", 1_500),
  study("js", "async", 500), // studied, never tested
];

const scores = getSubjectScores(subjects, tests, studySessions);

describe("getSubjectScores", () => {
  it("leaves out subjects with no tested sets", () => {
    expect(scores.map((s) => s.subjectId)).toEqual(["js", "react"]);
  });

  it("scores each set by its latest attempt, with its latest test and study times", () => {
    const set = { subjectId: "js", subjectName: "JS" };
    expect(scores[0].sets).toEqual([
      { ...set, setId: "scope", name: "scope set", score: 100, attempts: 2, mastered: 2, lastTestedAt: 5_000, lastStudiedAt: 4_500 },
      { ...set, setId: "closures", name: "closures set", score: 20, attempts: 1, mastered: 0, lastTestedAt: 4_000, lastStudiedAt: null },
      { ...set, setId: "async", name: "async set", score: null, attempts: 0, mastered: 0, lastTestedAt: null, lastStudiedAt: 500 },
    ]);
  });

  it("averages a subject over its tested sets only", () => {
    expect(scores[0].score).toBe(60); // (100 + 20) / 2; async doesn't count
    expect(scores[1].score).toBe(50); // hooks' latest, not its older 100
  });

  it("names the best and weakest tested set, with no weakest when only one is tested", () => {
    expect(scores[0].best.setId).toBe("scope");
    expect(scores[0].weakest?.setId).toBe("closures");
    expect(scores[1].best.setId).toBe("hooks");
    expect(scores[1].weakest).toBeNull();
  });

  it("gives each subject its latest test and study times across its sets", () => {
    expect(scores[0]).toMatchObject({ lastTestedAt: 5_000, lastStudiedAt: 4_500 });
    expect(scores[1]).toMatchObject({ lastTestedAt: 6_000, lastStudiedAt: 7_000 });
    const unstudied = getSubjectScores(subjects, tests, []);
    expect(unstudied[0].lastStudiedAt).toBeNull();
  });

  it("is empty with no tests, even with study sessions", () => {
    expect(getSubjectScores(subjects, [], studySessions)).toEqual([]);
  });
});

describe("getOverview", () => {
  it("averages every tested set equally and counts every test and answer", () => {
    const overview = getOverview(scores, tests);
    expect(overview.average).toBe(57); // (100 + 20 + 50) / 3 = 56.7
    expect(overview.testsTaken).toBe(6);
    expect(overview.questionsAnswered).toBe(10);
    expect(overview.strongest?.subjectId).toBe("js");
    expect(overview.weakest?.subjectId).toBe("react");
  });

  it("counts questions mastered from each set's latest attempt only", () => {
    // scope's two 4s count; hooks' older 4 doesn't, since its latest has none.
    expect(getOverview(scores, tests).questionsMastered).toBe(2);
  });

  it("has no weakest subject with only one subject", () => {
    const one = getSubjectScores([subjects[0]], tests, []);
    expect(getOverview(one, tests).weakest).toBeNull();
  });

  it("has no average or subjects before the first test", () => {
    expect(getOverview([], [])).toEqual({
      average: null,
      testsTaken: 0,
      questionsAnswered: 0,
      questionsMastered: 0,
      strongest: null,
      weakest: null,
    });
  });
});

describe("set lists", () => {
  it("getTestedSets lists every tested set, most recently tested first", () => {
    expect(getTestedSets(scores).map((s) => s.setId)).toEqual(["hooks", "scope", "closures"]);
  });

  it("getNeedsReview lists sets below 60%, lowest first", () => {
    expect(getNeedsReview(scores).map((s) => [s.setId, s.score])).toEqual([
      ["closures", 20],
      ["hooks", 50],
    ]);
  });

  it("getMasteredSets lists sets whose latest attempt was 100%", () => {
    // hooks scored 100 once, but its latest attempt didn't.
    expect(getMasteredSets(scores).map((s) => s.setId)).toEqual(["scope"]);
  });
});
