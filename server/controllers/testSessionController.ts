import type { Request, Response } from "express";
import * as cardModel from "../models/cardModel.ts";
import * as testSessionModel from "../models/testSessionModel.ts";
import { AppError } from "../utils/AppError.ts";
import { getPublishedSetOr404 } from "../utils/getOr404.ts";
import { paginate } from "../utils/pagination.ts";
import { isId } from "../utils/validate.ts";
import {
  validAnswers,
  validTimer,
  validTimes,
} from "../utils/validateSession.ts";

// A student's tests on one set. These all start with
// /api/v1/subjects/:subjectSlug/sets/:setSlug, and requireStudent runs
// first, so req.userId is always set.

type SetParams = { subjectSlug: string; setSlug: string };
type SetRequest = Request<SetParams>;

// GET /test-sessions?page=: one page of their tests, newest first.
export async function getTests(req: SetRequest, res: Response) {
  const set = await getPublishedSetOr404(req.params);

  const total = await testSessionModel.countTests(req.userId!, set.id);
  const pagination = paginate(req.query.page, total);
  const tests = await testSessionModel.getTests(req.userId!, set.id, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize, // rows to skip
  });

  res.status(200).json({
    status: "success",
    results: tests.length,
    pagination,
    data: { data: tests },
  });
}

// GET /test-sessions/:testSessionId: one test, with its answers.
export async function getTest(
  req: Request<SetParams & { testSessionId: string }>,
  res: Response,
) {
  const set = await getPublishedSetOr404(req.params);
  const test = await getTestWithResponses(
    req.userId!,
    set.id,
    req.params.testSessionId,
  );

  res.status(200).json({ status: "success", data: { data: test } });
}

// POST /test-sessions: saves a finished test.
export async function createTest(req: SetRequest, res: Response) {
  const set = await getPublishedSetOr404(req.params);
  const body = req.body ?? {};

  const timerSeconds = validTimer(body.timerSeconds);
  const times = validTimes(body);
  const answers = validAnswers(body.responses, timerSeconds);

  // Copy each question and answer from the database. A card that was
  // deleted during the test can't be copied, so it's left out.
  const cards = await cardModel.getPublishedCards(set.id, null);
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  const responses = answers.flatMap((answer) => {
    const card = cardsById.get(answer.cardId);
    if (!card) return [];
    return [{ ...answer, question: card.question, answer: card.answer }];
  });
  if (responses.length === 0) {
    throw new AppError("None of this test's cards are in this set.", 400);
  }

  const id = await testSessionModel.createTest({
    userId: req.userId!,
    setId: set.id,
    subjectName: set.subjectName,
    setName: set.name,
    timerSeconds,
    ...times,
    responses,
  });

  const test = await getTestWithResponses(req.userId!, set.id, id);
  res.status(201).json({ status: "success", data: { data: test } });
}

// GET /track-record: their overall record on a set. Null before their
// first test.
export async function getTrackRecord(req: SetRequest, res: Response) {
  const set = await getPublishedSetOr404(req.params);
  const record = await testSessionModel.getTrackRecord(req.userId!, set.id);

  res.status(200).json({ status: "success", data: { data: record } });
}

async function getTestWithResponses(
  userId: string,
  setId: string,
  testId: string,
) {
  const test = isId(testId)
    ? await testSessionModel.getTest(userId, setId, testId)
    : undefined;
  if (!test) throw new AppError("This test doesn't exist.", 404);

  return { ...test, responses: await testSessionModel.getResponses(test.id) };
}
