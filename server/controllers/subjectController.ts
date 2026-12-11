import type { Request, Response } from "express";
import * as subjectModel from "../models/subjectModel.ts";
import { AppError } from "../utils/AppError.ts";
import { getSubjectOr404 } from "../utils/getOr404.ts";
import { readListOptions } from "../utils/listOptions.ts";
import { paginate } from "../utils/pagination.ts";
import { makeUnique, toSlug } from "../utils/slug.ts";
import { validDescription, validName, validStatus } from "../utils/validate.ts";

// A request whose URL names a subject.
type SubjectRequest = Request<{ subjectSlug: string }>;

// ---- For everyone -----------------------------------------------------

// GET /api/v1/subjects: every published subject with its sets.
export async function getPublishedSubjects(_req: Request, res: Response) {
  const subjects = await subjectModel.getPublishedSubjects();

  res.status(200).json({
    status: "success",
    results: subjects.length,
    data: { data: subjects },
  });
}

// GET /api/v1/subjects/:subjectSlug: one published subject with its sets.
export async function getPublishedSubject(req: SubjectRequest, res: Response) {
  const subject = await subjectModel.getPublishedSubject(
    req.params.subjectSlug,
  );
  if (!subject) throw new AppError("This subject doesn't exist.", 404);

  res.status(200).json({ status: "success", data: { data: subject } });
}

// ---- For admins -------------------------------------------------------

// GET /api/v1/admin/subjects?query=&sort=&direction=&page=: one page of
// subjects, drafts included.
export async function getSubjects(req: Request, res: Response) {
  const options = readListOptions(req.query, "sets");

  const total = await subjectModel.countSubjects(options.query);
  const pagination = paginate(req.query.page, total);
  const subjects = await subjectModel.getSubjects({
    ...options,
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize, // rows to skip
  });

  res.status(200).json({
    status: "success",
    results: subjects.length,
    pagination,
    data: { data: subjects },
  });
}

// GET /api/v1/admin/subjects/:subjectSlug: one subject, even a draft.
export async function getSubject(req: SubjectRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);

  res.status(200).json({ status: "success", data: { data: subject } });
}

// POST /api/v1/admin/subjects: adds a subject, always as a draft.
export async function createSubject(req: Request, res: Response) {
  const name = validName(req.body?.name);
  const description = validDescription(req.body?.description);
  // addSlug made req.body.slug from the name.
  const slug = await unusedSlug(req.body.slug);

  await subjectModel.createSubject({
    name,
    slug,
    description,
    createdBy: req.userId!, // requireAdmin makes sure it's set
  });

  const subject = await getSubjectOr404(slug);
  res.status(201).json({ status: "success", data: { data: subject } });
}

// PATCH /api/v1/admin/subjects/:subjectSlug: changes the fields that were
// sent and keeps the rest. A new name can mean a new slug, so the response
// has the current one.
export async function updateSubject(req: SubjectRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);
  const body = req.body ?? {};

  const name = body.name === undefined ? subject.name : validName(body.name);
  const description =
    body.description === undefined
      ? subject.description
      : validDescription(body.description);
  const status =
    body.status === undefined ? subject.status : validStatus(body.status);

  // Keep the URL if the new name makes the same slug ("SQL" to "sql").
  const sameSlug = toSlug(name) === toSlug(subject.name);
  const slug = sameSlug ? subject.slug : await unusedSlug(body.slug);

  await subjectModel.updateSubject(subject.id, {
    name,
    slug,
    description,
    status,
  });

  const updated = await getSubjectOr404(slug);
  res.status(200).json({ status: "success", data: { data: updated } });
}

// DELETE /api/v1/admin/subjects/:subjectSlug: deletes a subject, with its
// sets and their cards.
export async function deleteSubject(req: SubjectRequest, res: Response) {
  const deleted = await subjectModel.deleteSubject(req.params.subjectSlug);
  if (!deleted) throw new AppError("This subject doesn't exist.", 404);

  res.status(204).end();
}

// ---- Helpers ----------------------------------------------------------

async function unusedSlug(slug: string) {
  return makeUnique(slug, await subjectModel.getSimilarSlugs(slug));
}
