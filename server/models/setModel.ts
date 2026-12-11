import { pool } from "../config/db.ts";
import type { ListOptions } from "../utils/listOptions.ts";
import type { ContentStatus } from "../utils/validate.ts";

// The queries about sets.

// A set as everyone sees it, with the subject it's in.
export interface PublishedSet {
  id: string;
  slug: string;
  name: string;
  description: string;
  subjectSlug: string;
  subjectName: string;
  cardCount: number;
}

// A set as admins see it.
export interface AdminSet {
  id: string;
  slug: string;
  subjectId: string;
  name: string;
  description: string;
  status: ContentStatus;
  cardCount: number;
}

// ---- For everyone: published only -------------------------------------

// One published set. Undefined if there's none, or its subject is a draft.
export async function getPublishedSet(
  subjectSlug: string,
  setSlug: string,
): Promise<PublishedSet | undefined> {
  // JOIN, not LEFT JOIN, for the subject: every set has one.
  const { rows } = await pool.query<PublishedSet>(
    `SELECT sets.id,
            sets.slug,
            sets.name,
            sets.description,
            subjects.slug AS "subjectSlug",
            subjects.name AS "subjectName",
            COUNT(flashcards.id)::int AS "cardCount"
     FROM sets
     JOIN subjects ON subjects.id = sets.subject_id
     LEFT JOIN flashcards ON flashcards.set_id = sets.id
     WHERE subjects.slug = $1
       AND sets.slug = $2
       AND subjects.status = 'published'
       AND sets.status = 'published'
     GROUP BY sets.id, subjects.id`,
    [subjectSlug, setSlug],
  );
  return rows[0];
}

// ---- For admins: drafts too -------------------------------------------

// The start of the queries that return AdminSet.
const SELECT_SET = `
  SELECT sets.id,
         sets.slug,
         sets.subject_id AS "subjectId",
         sets.name,
         sets.description,
         sets.status,
         COUNT(flashcards.id)::int AS "cardCount"
  FROM sets
  LEFT JOIN flashcards ON flashcards.set_id = sets.id
`;

// This subject's sets whose name contains the search. An empty search
// matches everything.
const MATCHES =
  "sets.subject_id = $1 AND strpos(lower(sets.name), lower($2)) > 0";

// As in subjectModel: user input only picks one of these.
const ORDER_BY = {
  name: {
    asc: "sets.name ASC",
    desc: "sets.name DESC",
  },
  // Sets with equally many cards go A–Z.
  cards: {
    asc: `"cardCount" ASC, sets.name ASC`,
    desc: `"cardCount" DESC, sets.name ASC`,
  },
};

interface GetSetsOptions extends ListOptions<"cards"> {
  limit: number;
  offset: number;
}

// How many of a subject's sets match a search.
export async function countSets(
  subjectId: string,
  query: string,
): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM sets WHERE ${MATCHES}`,
    [subjectId, query],
  );
  return rows[0].count;
}

// One page of a subject's sets that match a search.
export async function getSets(
  subjectId: string,
  { query, sort, direction, limit, offset }: GetSetsOptions,
): Promise<AdminSet[]> {
  const { rows } = await pool.query<AdminSet>(
    `${SELECT_SET}
     WHERE ${MATCHES}
     GROUP BY sets.id
     ORDER BY ${ORDER_BY[sort][direction]}
     LIMIT $3 OFFSET $4`,
    [subjectId, query, limit, offset],
  );
  return rows;
}

export async function getSet(
  subjectId: string,
  slug: string,
): Promise<AdminSet | undefined> {
  const { rows } = await pool.query<AdminSet>(
    `${SELECT_SET}
     WHERE sets.subject_id = $1 AND sets.slug = $2
     GROUP BY sets.id`,
    [subjectId, slug],
  );
  return rows[0];
}

// Slugs in use in this subject that are this one or start with it and a
// dash, such as "hooks" and "hooks-2".
export async function getSimilarSlugs(
  subjectId: string,
  slug: string,
): Promise<string[]> {
  const { rows } = await pool.query<{ slug: string }>(
    `SELECT slug
     FROM sets
     WHERE subject_id = $1 AND (slug = $2 OR slug LIKE $2 || '-%')`,
    [subjectId, slug],
  );
  return rows.map((row) => row.slug);
}

interface NewSet {
  name: string;
  slug: string;
  description: string;
}

// The table's default makes it a draft.
export async function createSet(
  subjectId: string,
  { name, slug, description, createdBy }: NewSet & { createdBy: string },
) {
  await pool.query(
    `INSERT INTO sets (subject_id, name, slug, description, created_by)
     VALUES ($1, $2, $3, $4, $5)`,
    [subjectId, name, slug, description, createdBy],
  );
}

export async function updateSet(
  id: string,
  { name, slug, description, status }: NewSet & { status: ContentStatus },
) {
  await pool.query(
    `UPDATE sets
     SET name = $2, slug = $3, description = $4, status = $5
     WHERE id = $1`,
    [id, name, slug, description, status],
  );
}

// Its cards go too (ON DELETE CASCADE). Returns false if there was no such
// set.
export async function deleteSet(
  subjectId: string,
  slug: string,
): Promise<boolean> {
  const result = await pool.query(
    "DELETE FROM sets WHERE subject_id = $1 AND slug = $2",
    [subjectId, slug],
  );
  return result.rowCount === 1;
}
