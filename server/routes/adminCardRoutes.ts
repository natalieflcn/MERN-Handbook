import { Router } from "express";
import * as cardController from "../controllers/cardController.ts";

// /api/v1/admin/subjects/:subjectSlug/sets/:setSlug/cards: for admins,
// drafts too.
const adminCardRouter = Router({ mergeParams: true });

adminCardRouter
  .route("/")
  .get(cardController.getCards)
  .post(cardController.createCard);

adminCardRouter
  .route("/:cardId")
  .get(cardController.getCard)
  .patch(cardController.updateCard)
  .delete(cardController.deleteCard);

export default adminCardRouter;
