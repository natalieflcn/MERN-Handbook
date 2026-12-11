import { Router } from "express";
import * as healthController from "../controllers/healthController.ts";

export const healthRouter = Router();

healthRouter.get("/", healthController.getHealth);
