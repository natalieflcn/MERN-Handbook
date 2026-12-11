import * as setModel from "../models/setModel.ts";
import * as subjectModel from "../models/subjectModel.ts";
import { AppError } from "./AppError.ts";

// Get the subject or set that a URL names, or throw a 404.

// ---- For everyone: published only -------------------------------------

export async function getPublishedSetOr404({
  subjectSlug,
  setSlug,
}: {
  subjectSlug: string;
  setSlug: string;
}) {
  const set = await setModel.getPublishedSet(subjectSlug, setSlug);
  if (!set) throw new AppError("This set doesn't exist.", 404);
  return set;
}

// ---- For admins: drafts too -------------------------------------------

export async function getSubjectOr404(slug: string) {
  const subject = await subjectModel.getSubject(slug);
  if (!subject) throw new AppError("This subject doesn't exist.", 404);
  return subject;
}

// Set slugs are only unique within a subject, so getting one takes both.
export async function getSetOr404(subjectId: string, slug: string) {
  const set = await setModel.getSet(subjectId, slug);
  if (!set) throw new AppError("This set doesn't exist.", 404);
  return set;
}
