import type { Request, Response } from "express";
import * as subjectModel from "../models/subjectModel.ts";

// GET /api/v1/subjects: every published subject with its sets.
export async function listSubjects(_req: Request, res: Response) {
  const subjects = await subjectModel.findPublishedSubjects();

  res.status(200).json({
    status: "success",
    results: subjects.length,
    data: { data: subjects },
  });
}
