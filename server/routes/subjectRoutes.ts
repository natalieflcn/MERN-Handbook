import { Router } from "express";
import * as subjectController from "../controllers/subjectController.ts";
import setRouter from "./setRoutes.ts";

// /api/v1/subjects: for everyone, published subjects only.
const subjectRouter = Router();

subjectRouter.get("/", subjectController.getPublishedSubjects);
subjectRouter.get("/:subjectSlug", subjectController.getPublishedSubject);
subjectRouter.use("/:subjectSlug/sets", setRouter);

export default subjectRouter;
