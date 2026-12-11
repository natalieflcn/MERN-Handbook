import { Router } from "express";
import * as authController from "../controllers/authController.ts";
import * as cardController from "../controllers/cardController.ts";
import { limitCards } from "../middleware/limitCards.ts";

// /api/v1/subjects/:subjectSlug/sets/:setSlug/cards: for everyone,
// published sets only.
const cardRouter = Router({ mergeParams: true });

// Not protect, because guests can use these too.
cardRouter.use(authController.identifyUser);

cardRouter.get("/", limitCards, cardController.getPublishedCards);
cardRouter.get("/study", cardController.getStudyCards);

export default cardRouter;
