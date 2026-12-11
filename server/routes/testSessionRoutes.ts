import { Router } from "express";
import * as testSessionController from "../controllers/testSessionController.ts";

// /api/v1/subjects/:subjectSlug/sets/:setSlug/test-sessions: for students,
// their own tests (setRoutes.ts runs requireStudent).
const testSessionRouter = Router({ mergeParams: true });

testSessionRouter
  .route("/")
  .get(testSessionController.getTests)
  .post(testSessionController.createTest);

testSessionRouter.get("/:testSessionId", testSessionController.getTest);

export default testSessionRouter;
