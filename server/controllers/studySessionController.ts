import type { Request, Response } from "express";
import * as studySessionModel from "../models/studySessionModel.ts";
import { AppError } from "../utils/AppError.ts";
import { getPublishedSetOr404 } from "../utils/getOr404.ts";
import { validTimes } from "../utils/validateSession.ts";

// POST /api/v1/subjects/:subjectSlug/sets/:setSlug/study-sessions: saves
// that a student finished studying a set, for their activity calendar.
export async function createStudySession(
  req: Request<{ subjectSlug: string; setSlug: string }>,
  res: Response,
) {
  const set = await getPublishedSetOr404(req.params);
  if (set.cardCount === 0) throw new AppError("This set has no cards.", 400);

  const session = await studySessionModel.createStudySession({
    userId: req.user!.id,
    setId: set.id,
    cardCount: set.cardCount,
    ...validTimes(req.body ?? {}),
  });

  res.status(201).json({ status: "success", data: { data: session } });
}
