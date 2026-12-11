import { Router } from "express";
import * as setController from "../controllers/setController.ts";
import { addSlug } from "../middleware/addSlug.ts";
import adminCardRouter from "./adminCardRoutes.ts";

// /api/v1/admin/subjects/:subjectSlug/sets: for admins, drafts too.
const adminSetRouter = Router({ mergeParams: true });

adminSetRouter
  .route("/")
  .get(setController.getSets)
  .post(addSlug, setController.createSet);

adminSetRouter
  .route("/:setSlug")
  .get(setController.getSet)
  .patch(addSlug, setController.updateSet)
  .delete(setController.deleteSet);

adminSetRouter.use("/:setSlug/cards", adminCardRouter);

export default adminSetRouter;
