import { Router } from "express";
import { loginLimiter, resetLimiter } from "../config/rateLimit.ts";
import * as authController from "../controllers/authController.ts";

// /api/v1: signing up, logging in and out, and forgotten passwords.
const authRouter = Router();

authRouter.post("/users", authController.signUp);
authRouter.post("/login", loginLimiter, authController.login);
authRouter.post("/logout", authController.logout);
authRouter.post(
  "/password-reset",
  resetLimiter,
  authController.requestPasswordReset,
);
authRouter.patch("/password-reset/:token", authController.resetPassword);

export default authRouter;
