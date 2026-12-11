import type { RequestHandler } from "express";
import { toSlug } from "../utils/slug.ts";

// Makes req.body.slug from req.body.name. For creating and renaming
// subjects and sets. The controller checks that the slug isn't taken.
export const addSlug: RequestHandler = (req, _res, next) => {
  // Express leaves req.body undefined if the request had no body.
  if (typeof req.body?.name === "string") {
    req.body.slug = toSlug(req.body.name);
  }
  next();
};
