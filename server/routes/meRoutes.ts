import { Router } from "express";
import * as authController from "../controllers/authController.ts";
import * as meController from "../controllers/meController.ts";

// /api/v1/me: the logged-in user's own account.
const meRouter = Router();

meRouter.use(authController.protect);

meRouter
  .route("/")
  .get(meController.getMe)
  .patch(meController.updateMe)
  .delete(meController.deleteMe);

meRouter.patch("/password", meController.updateMyPassword);
meRouter.get(
  "/dashboard",
  authController.restrictTo("student"),
  meController.getMyDashboard,
);

export default meRouter;
