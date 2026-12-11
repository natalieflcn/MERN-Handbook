import slugify from "slugify";

// Pages in the frontend, such as /admin/content/new, so no subject or set
// can have these as its slug.
const RESERVED_SLUGS = ["new", "edit"];

// "Promises & Async" → "promises-and-async". A name with no letters or
// numbers that can go in a URL becomes "untitled".
export function toSlug(name: string): string {
  return slugify(name, { lower: true, strict: true }) || "untitled";
}

// The slug itself if it's free, otherwise slug-2, slug-3 and so on.
export function makeUnique(slug: string, taken: string[]): string {
  const unavailable = new Set([...taken, ...RESERVED_SLUGS]);
  let candidate = slug;
  for (let n = 2; unavailable.has(candidate); n++) candidate = `${slug}-${n}`;
  return candidate;
}
