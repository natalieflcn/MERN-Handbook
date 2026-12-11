import { Router } from "express";
import * as authController from "../controllers/authController.ts";
import * as testSessionController from "../controllers/testSessionController.ts";

// /api/v1/subjects/:subjectSlug/sets/:setSlug/test-sessions: for students,
// their own tests.
const testSessionRouter = Router({ mergeParams: true });

testSessionRouter.use(
  authController.protect,
  authController.restrictTo("student"),
);

testSessionRouter
  .route("/")
  .get(testSessionController.getTests)
  .post(testSessionController.createTest);

testSessionRouter.get("/:testSessionId", testSessionController.getTest);

export default testSessionRouter;
