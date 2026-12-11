import { pool } from "../config/db.ts";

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

// Every published subject with its published sets, oldest first.
export async function findPublishedSubjects(): Promise<SubjectWithSets[]> {
  const subjects = await pool.query<Omit<SubjectWithSets, "sets">>(
    `SELECT id, slug, name, description
     FROM subjects
     WHERE status = 'published'
     ORDER BY id`,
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
     ORDER BY sets.id`,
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
