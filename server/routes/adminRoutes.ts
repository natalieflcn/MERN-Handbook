import { Router } from "express";
import * as adminDashboardController from "../controllers/adminDashboardController.ts";
import * as authController from "../controllers/authController.ts";
import adminSubjectRouter from "./adminSubjectRoutes.ts";
import adminUserRouter from "./adminUserRoutes.ts";

// /api/v1/admin: every admin route. protect and restrictTo come first,
// so none of them can be reached without passing both.
const adminRouter = Router();

adminRouter.use(authController.protect, authController.restrictTo("admin"));

adminRouter.get("/dashboard", adminDashboardController.getAdminDashboard);
adminRouter.use("/subjects", adminSubjectRouter);
adminRouter.use("/users", adminUserRouter);

export default adminRouter;
