import type { RequestHandler } from "express";

const GUEST_CARD_COUNT = 3;

// Decides how many of a set's cards to send for browsing: all of them to a
// logged-in user, only the first few to a guest. The controller reads the limit from
// res.locals, where Express lets middleware leave values for later steps.
export const limitCards: RequestHandler = (req, res, next) => {
  res.locals.cardLimit = req.userId ? null : GUEST_CARD_COUNT; // null: no limit
  next();
};
