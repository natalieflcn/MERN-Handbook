import { Router } from "express";
import * as adminDashboardController from "../controllers/adminDashboardController.ts";
import { requireAdmin } from "../middleware/auth.ts";
import adminSubjectRouter from "./adminSubjectRoutes.ts";
import adminUserRouter from "./adminUserRoutes.ts";

// /api/v1/admin: every admin route. requireAdmin comes first, so none of
// them can be reached without it.
const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get("/dashboard", adminDashboardController.getAdminDashboard);
adminRouter.use("/subjects", adminSubjectRouter);
adminRouter.use("/users", adminUserRouter);

export default adminRouter;
