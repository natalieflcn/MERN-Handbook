import type { Request, Response } from "express";
import * as setModel from "../models/setModel.ts";
import { AppError } from "../utils/AppError.ts";
import {
  getPublishedSetOr404,
  getSetOr404,
  getSubjectOr404,
} from "../utils/getOr404.ts";
import { readListOptions } from "../utils/listOptions.ts";
import { paginate } from "../utils/pagination.ts";
import { makeUnique, toSlug } from "../utils/slug.ts";
import { validDescription, validName, validStatus } from "../utils/validate.ts";

// A request whose URL names a subject, or a subject and one of its sets.
type SubjectRequest = Request<{ subjectSlug: string }>;
type SetRequest = Request<{ subjectSlug: string; setSlug: string }>;

// ---- For everyone -----------------------------------------------------

// GET /api/v1/subjects/:subjectSlug/sets/:setSlug: one published set.
export async function getPublishedSet(req: SetRequest, res: Response) {
  const set = await getPublishedSetOr404(req.params);

  res.status(200).json({ status: "success", data: { data: set } });
}

// ---- For admins -------------------------------------------------------

// GET /api/v1/admin/subjects/:subjectSlug/sets?query=&sort=&direction=&page=:
// one page of a subject's sets, drafts included.
export async function getSets(req: SubjectRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);
  const options = readListOptions(req.query, "cards");

  const total = await setModel.countSets(subject.id, options.query);
  const pagination = paginate(req.query.page, total);
  const sets = await setModel.getSets(subject.id, {
    ...options,
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize, // rows to skip
  });

  res.status(200).json({
    status: "success",
    results: sets.length,
    pagination,
    data: { data: sets },
  });
}

// GET /api/v1/admin/subjects/:subjectSlug/sets/:setSlug: one set, even a
// draft.
export async function getSet(req: SetRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);
  const set = await getSetOr404(subject.id, req.params.setSlug);

  res.status(200).json({ status: "success", data: { data: set } });
}

// POST /api/v1/admin/subjects/:subjectSlug/sets: adds a set to a subject,
// always as a draft.
export async function createSet(req: SubjectRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);

  const name = validName(req.body?.name);
  const description = validDescription(req.body?.description);
  // addSlug made req.body.slug from the name.
  const slug = await unusedSlug(subject.id, req.body.slug);

  await setModel.createSet(subject.id, {
    name,
    slug,
    description,
    createdBy: req.user!.id,
  });

  const set = await getSetOr404(subject.id, slug);
  res.status(201).json({ status: "success", data: { data: set } });
}

// PATCH /api/v1/admin/subjects/:subjectSlug/sets/:setSlug: changes the
// fields that were sent and keeps the rest. A new name can mean a new slug,
// so the response has the current one.
export async function updateSet(req: SetRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);
  const set = await getSetOr404(subject.id, req.params.setSlug);
  const body = req.body ?? {};

  const name = body.name === undefined ? set.name : validName(body.name);
  const description =
    body.description === undefined
      ? set.description
      : validDescription(body.description);
  const status =
    body.status === undefined ? set.status : validStatus(body.status);

  // Keep the URL if the new name makes the same slug ("Hooks" to "hooks").
  const sameSlug = toSlug(name) === toSlug(set.name);
  const slug = sameSlug ? set.slug : await unusedSlug(subject.id, body.slug);

  await setModel.updateSet(set.id, { name, slug, description, status });

  const updated = await getSetOr404(subject.id, slug);
  res.status(200).json({ status: "success", data: { data: updated } });
}

// DELETE /api/v1/admin/subjects/:subjectSlug/sets/:setSlug: deletes a set,
// with its cards.
export async function deleteSet(req: SetRequest, res: Response) {
  const subject = await getSubjectOr404(req.params.subjectSlug);
  const deleted = await setModel.deleteSet(subject.id, req.params.setSlug);
  if (!deleted) throw new AppError("This set doesn't exist.", 404);

  res.status(204).end();
}

// ---- Helpers ----------------------------------------------------------

async function unusedSlug(subjectId: string, slug: string) {
  return makeUnique(slug, await setModel.getSimilarSlugs(subjectId, slug));
}
