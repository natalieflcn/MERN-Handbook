import { Router } from "express";
import * as adminUserController from "../controllers/adminUserController.ts";

// /api/v1/admin/users
const adminUserRouter = Router();

adminUserRouter
  .route("/")
  .get(adminUserController.getUsers)
  .post(adminUserController.createAdmin);

adminUserRouter
  .route("/:userId")
  .get(adminUserController.getUser)
  .patch(adminUserController.updateStudent)
  .delete(adminUserController.deleteStudent);

adminUserRouter.patch(
  "/:userId/password",
  adminUserController.updateStudentPassword,
);
adminUserRouter.get(
  "/:userId/test-sessions",
  adminUserController.getStudentTests,
);

export default adminUserRouter;
