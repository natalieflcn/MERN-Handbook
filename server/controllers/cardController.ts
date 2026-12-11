import type { Request, Response } from "express";
import * as cardModel from "../models/cardModel.ts";
import { AppError } from "../utils/AppError.ts";
import {
  getPublishedSetOr404,
  getSetOr404,
  getSubjectOr404,
} from "../utils/getOr404.ts";
import { paginate } from "../utils/pagination.ts";
import { isId, validAnswer, validQuestion } from "../utils/validate.ts";

const MAX_CARDS_PER_SET = 30;

// What the URL names: a set, or a set and one of its cards.
// (A type, not an interface, which Express can't combine with middleware.)
type SetParams = {
  subjectSlug: string;
  setSlug: string;
};
type SetRequest = Request<SetParams>;
type CardRequest = Request<SetParams & { cardId: string }>;

// ---- For everyone -----------------------------------------------------

// These start with /api/v1/subjects/:subjectSlug/sets/:setSlug. Neither is
// in pages.

// GET /cards: a published set's cards, to browse: all of them for a
// logged-in user, the first three for a guest (limitCards decides).
export async function getPublishedCards(req: SetRequest, res: Response) {
  const set = await getPublishedSetOr404(req.params);

  const cards = await cardModel.getPublishedCards(set.id, res.locals.cardLimit);

  res.status(200).json({
    status: "success",
    results: cards.length,
    data: { data: cards },
  });
}

// GET /cards/study: all of a published set's cards, for a study session.
// Guests get them all too.
// Students also get each card's grade from their latest test, which decides
// how often it comes up.
export async function getStudyCards(req: SetRequest, res: Response) {
  const set = await getPublishedSetOr404(req.params);

  const cards = await cardModel.getStudyCards(set.id, req.user?.id);

  res.status(200).json({
    status: "success",
    results: cards.length,
    data: { data: cards },
  });
}

// ---- For admins -------------------------------------------------------
// These all start with /api/v1/admin/subjects/:subjectSlug/sets/:setSlug.

// GET /cards?page=: one page of a set's cards.
export async function getCards(req: SetRequest, res: Response) {
  const set = await getSetFromUrl(req.params);

  const pagination = paginate(req.query.page, set.cardCount);
  const cards = await cardModel.getCards(set.id, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize, // rows to skip
  });

  res.status(200).json({
    status: "success",
    results: cards.length,
    pagination,
    data: { data: cards },
  });
}

// GET /cards/:cardId: one card.
export async function getCard(req: CardRequest, res: Response) {
  const set = await getSetFromUrl(req.params);
  const card = await getCardOr404(set.id, req.params.cardId);

  res.status(200).json({ status: "success", data: { data: card } });
}

// POST /cards: adds a card to the end of a set, unless the set is full.
export async function createCard(req: SetRequest, res: Response) {
  const set = await getSetFromUrl(req.params);

  const question = validQuestion(req.body?.question);
  const answer = validAnswer(req.body?.answer);
  if (set.cardCount >= MAX_CARDS_PER_SET) {
    throw new AppError(
      `This set is full. A set holds at most ${MAX_CARDS_PER_SET} cards.`,
      409,
    );
  }

  const card = await cardModel.createCard(set.id, {
    question,
    answer,
    createdBy: req.user!.id,
  });

  res.status(201).json({ status: "success", data: { data: card } });
}

// PATCH /cards/:cardId: changes the fields that were sent and keeps the
// rest.
export async function updateCard(req: CardRequest, res: Response) {
  const set = await getSetFromUrl(req.params);
  const card = await getCardOr404(set.id, req.params.cardId);
  const body = req.body ?? {};

  const question =
    body.question === undefined ? card.question : validQuestion(body.question);
  const answer =
    body.answer === undefined ? card.answer : validAnswer(body.answer);

  const updated = await cardModel.updateCard(set.id, card.id, {
    question,
    answer,
  });
  if (!updated) throw new AppError("This card doesn't exist.", 404);

  res.status(200).json({ status: "success", data: { data: updated } });
}

// DELETE /cards/:cardId: deletes a card.
export async function deleteCard(req: CardRequest, res: Response) {
  const set = await getSetFromUrl(req.params);
  const card = await getCardOr404(set.id, req.params.cardId);

  const deleted = await cardModel.deleteCard(set.id, card.id);
  if (!deleted) throw new AppError("This card doesn't exist.", 404);

  res.status(204).end();
}

// ---- Helpers ----------------------------------------------------------

// The set an admin URL names, drafts included.
async function getSetFromUrl({ subjectSlug, setSlug }: SetParams) {
  const subject = await getSubjectOr404(subjectSlug);
  return getSetOr404(subject.id, setSlug);
}

async function getCardOr404(setId: string, cardId: string) {
  const card = isId(cardId)
    ? await cardModel.getCard(setId, cardId)
    : undefined;
  if (!card) throw new AppError("This card doesn't exist.", 404);
  return card;
}
