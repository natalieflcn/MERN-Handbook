import { Router } from "express";
import * as subjectController from "../controllers/subjectController.ts";
import { addSlug } from "../middleware/addSlug.ts";
import adminSetRouter from "./adminSetRoutes.ts";

// /api/v1/admin/subjects: for admins, drafts too.
const adminSubjectRouter = Router();

adminSubjectRouter
  .route("/")
  .get(subjectController.getSubjects)
  .post(addSlug, subjectController.createSubject);

adminSubjectRouter
  .route("/:subjectSlug")
  .get(subjectController.getSubject)
  .patch(addSlug, subjectController.updateSubject)
  .delete(subjectController.deleteSubject);

adminSubjectRouter.use("/:subjectSlug/sets", adminSetRouter);

export default adminSubjectRouter;
