import { Router } from "express";
import * as authController from "../controllers/authController.ts";
import * as setController from "../controllers/setController.ts";
import * as studySessionController from "../controllers/studySessionController.ts";
import * as testSessionController from "../controllers/testSessionController.ts";
import cardRouter from "./cardRoutes.ts";
import testSessionRouter from "./testSessionRoutes.ts";

// /api/v1/subjects/:subjectSlug/sets: for everyone, published sets only.
// mergeParams lets this router read :subjectSlug, which is in the part of
// the URL that the subject router matched.
const setRouter = Router({ mergeParams: true });

setRouter.get("/:setSlug", setController.getPublishedSet);
setRouter.use("/:setSlug/cards", cardRouter);

// For students only.
setRouter.post(
  "/:setSlug/study-sessions",
  authController.protect,
  authController.restrictTo("student"),
  studySessionController.createStudySession,
);
setRouter.get(
  "/:setSlug/track-record",
  authController.protect,
  authController.restrictTo("student"),
  testSessionController.getTrackRecord,
);
setRouter.use("/:setSlug/test-sessions", testSessionRouter);

export default setRouter;
