import { Router } from "express";
import { listSubjects } from "../controllers/subjectController.ts";

export const subjectRouter = Router();

subjectRouter.get("/", listSubjects);
