import { pool } from "../config/db.ts";
import type { ListOptions } from "../utils/listOptions.ts";
import type { ContentStatus } from "../utils/validate.ts";

// The queries about subjects. Controllers call these instead of writing SQL
// themselves.

// Postgres sends BIGINT ids as text, because they can be larger than a
// JavaScript number can hold.
export interface SetSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  cardCount: number;
}

export interface SubjectWithSets {
  id: string;
  slug: string;
  name: string;
  description: string;
  sets: SetSummary[];
}

// A subject as admins see it: counts instead of its sets.
export interface SubjectSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: ContentStatus;
  setCount: number;
  cardCount: number;
}

// ---- For everyone: published only -------------------------------------

// Every published subject with its published sets, both sorted by name.
export async function getPublishedSubjects(): Promise<SubjectWithSets[]> {
  const subjects = await pool.query<Omit<SubjectWithSets, "sets">>(
    `SELECT id, slug, name, description
     FROM subjects
     WHERE status = 'published'
     ORDER BY name`,
  );

  // LEFT JOIN keeps sets that have no cards yet; they count as 0.
  const sets = await pool.query<SetSummary & { subjectId: string }>(
    `SELECT sets.id,
            sets.subject_id AS "subjectId",
            sets.slug,
            sets.name,
            sets.description,
            COUNT(flashcards.id)::int AS "cardCount"
     FROM sets
     LEFT JOIN flashcards ON flashcards.set_id = sets.id
     WHERE sets.status = 'published'
     GROUP BY sets.id
     ORDER BY sets.name`,
  );

  // Put each set inside its subject.
  return subjects.rows.map((subject) => ({
    ...subject,
    sets: sets.rows
      .filter((set) => set.subjectId === subject.id)
      .map(({ id, slug, name, description, cardCount }) => ({
        id,
        slug,
        name,
        description,
        cardCount,
      })),
  }));
}

// One published subject with its published sets. Undefined if there's none.
export async function getPublishedSubject(
  slug: string,
): Promise<SubjectWithSets | undefined> {
  const subjects = await pool.query<Omit<SubjectWithSets, "sets">>(
    `SELECT id, slug, name, description
     FROM subjects
     WHERE slug = $1 AND status = 'published'`,
    [slug],
  );
  if (subjects.rows.length === 0) return undefined;
  const subject = subjects.rows[0];

  const sets = await pool.query<SetSummary>(
    `SELECT sets.id,
            sets.slug,
            sets.name,
            sets.description,
            COUNT(flashcards.id)::int AS "cardCount"
     FROM sets
     LEFT JOIN flashcards ON flashcards.set_id = sets.id
     WHERE sets.subject_id = $1 AND sets.status = 'published'
     GROUP BY sets.id
     ORDER BY sets.name`,
    [subject.id],
  );
  return { ...subject, sets: sets.rows };
}

// ---- For admins: drafts too -------------------------------------------

// The start of the queries that return SubjectSummary. Joining the cards
// repeats each set once per card, so sets are counted with DISTINCT.
const SELECT_SUMMARY = `
  SELECT subjects.id,
         subjects.slug,
         subjects.name,
         subjects.description,
         subjects.status,
         COUNT(DISTINCT sets.id)::int AS "setCount",
         COUNT(flashcards.id)::int AS "cardCount"
  FROM subjects
  LEFT JOIN sets ON sets.subject_id = subjects.id
  LEFT JOIN flashcards ON flashcards.set_id = sets.id
`;

// Whether the name contains the search. An empty search matches everything.
const NAME_MATCHES = "strpos(lower(subjects.name), lower($1)) > 0";

// ORDER BY can't take a $1 value, so the choices are written out here. User
// input only picks one and never goes into the SQL itself.
const ORDER_BY = {
  name: {
    asc: "subjects.name ASC",
    desc: "subjects.name DESC",
  },
  // Subjects with equally many sets go A–Z.
  sets: {
    asc: `"setCount" ASC, subjects.name ASC`,
    desc: `"setCount" DESC, subjects.name ASC`,
  },
};

interface GetSubjectsOptions extends ListOptions<"sets"> {
  limit: number;
  offset: number;
}

// How many subjects match a search.
export async function countSubjects(query: string): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM subjects WHERE ${NAME_MATCHES}`,
    [query],
  );
  return rows[0].count;
}

// One page of the subjects that match a search.
export async function getSubjects({
  query,
  sort,
  direction,
  limit,
  offset,
}: GetSubjectsOptions): Promise<SubjectSummary[]> {
  const { rows } = await pool.query<SubjectSummary>(
    `${SELECT_SUMMARY}
     WHERE ${NAME_MATCHES}
     GROUP BY subjects.id
     ORDER BY ${ORDER_BY[sort][direction]}
     LIMIT $2 OFFSET $3`,
    [query, limit, offset],
  );
  return rows;
}

export async function getSubject(
  slug: string,
): Promise<SubjectSummary | undefined> {
  const { rows } = await pool.query<SubjectSummary>(
    `${SELECT_SUMMARY}
     WHERE subjects.slug = $1
     GROUP BY subjects.id`,
    [slug],
  );
  return rows[0];
}

// Slugs already in use that are this one or start with it and a dash, such
// as "react" and "react-2".
export async function getSimilarSlugs(slug: string): Promise<string[]> {
  const { rows } = await pool.query<{ slug: string }>(
    `SELECT slug FROM subjects WHERE slug = $1 OR slug LIKE $1 || '-%'`,
    [slug],
  );
  return rows.map((row) => row.slug);
}

interface NewSubject {
  name: string;
  slug: string;
  description: string;
}

// The table's default makes it a draft.
export async function createSubject({
  name,
  slug,
  description,
  createdBy,
}: NewSubject & { createdBy: string }) {
  await pool.query(
    `INSERT INTO subjects (name, slug, description, created_by)
     VALUES ($1, $2, $3, $4)`,
    [name, slug, description, createdBy],
  );
}

export async function updateSubject(
  id: string,
  { name, slug, description, status }: NewSubject & { status: ContentStatus },
) {
  await pool.query(
    `UPDATE subjects
     SET name = $2, slug = $3, description = $4, status = $5
     WHERE id = $1`,
    [id, name, slug, description, status],
  );
}

// Its sets and cards go too (ON DELETE CASCADE). Returns false if there was
// no such subject.
export async function deleteSubject(slug: string): Promise<boolean> {
  const result = await pool.query("DELETE FROM subjects WHERE slug = $1", [
    slug,
  ]);
  return result.rowCount === 1;
}
