import { Router } from "express";
import * as meController from "../controllers/meController.ts";
import { requireLogin, requireStudent } from "../middleware/auth.ts";

// /api/v1/me: the logged-in user's own account.
const meRouter = Router();

meRouter.use(requireLogin);

meRouter
  .route("/")
  .get(meController.getMe)
  .patch(meController.updateMe)
  .delete(meController.deleteMe);

meRouter.patch("/password", meController.updateMyPassword);
meRouter.get("/dashboard", requireStudent, meController.getMyDashboard);

export default meRouter;
