import { pool } from "../config/db.ts";

// The queries about flashcards.

export interface Card {
  id: string;
  question: string;
  answer: string;
}

interface CardInput {
  question: string;
  answer: string;
}

// A set's cards, in order: the first `limit`, or all of them if it's null
// (LIMIT NULL means no limit).
export async function getPublishedCards(
  setId: string,
  limit: number | null,
): Promise<Card[]> {
  const { rows } = await pool.query<Card>(
    `SELECT id, question, answer
     FROM flashcards
     WHERE set_id = $1
     ORDER BY id
     LIMIT $2`,
    [setId, limit],
  );
  return rows;
}

export interface StudyCard extends Card {
  // The student's grade on this card in their latest test that had it. Null
  // for guests, and for cards they haven't been tested on.
  lastGrade: number | null;
}

// Every card in a set, in order, for a study session. The query in
// brackets finds the student's latest grade on each card: DISTINCT ON keeps
// one row per card, and ORDER BY makes it the newest.
export async function getStudyCards(
  setId: string,
  userId: string | undefined,
): Promise<StudyCard[]> {
  const { rows } = await pool.query<StudyCard>(
    `SELECT flashcards.id,
            flashcards.question,
            flashcards.answer,
            latest.grade AS "lastGrade"
     FROM flashcards
     LEFT JOIN (
       SELECT DISTINCT ON (test_responses.card_id)
              test_responses.card_id,
              test_responses.grade
       FROM test_responses
       JOIN test_sessions ON test_sessions.id = test_responses.test_session_id
       WHERE test_sessions.user_id = $2 AND test_sessions.set_id = $1
       ORDER BY test_responses.card_id,
                test_sessions.ended_at DESC,
                test_sessions.id DESC
     ) AS latest ON latest.card_id = flashcards.id
     WHERE flashcards.set_id = $1
     ORDER BY flashcards.id`,
    [setId, userId ?? null],
  );
  return rows;
}

// One page of a set's cards, in order.
export async function getCards(
  setId: string,
  { limit, offset }: { limit: number; offset: number },
): Promise<Card[]> {
  const { rows } = await pool.query<Card>(
    `SELECT id, question, answer
     FROM flashcards
     WHERE set_id = $1
     ORDER BY id
     LIMIT $2 OFFSET $3`,
    [setId, limit, offset],
  );
  return rows;
}

// One card, only if it's in this set. The same goes for changing and
// deleting one below.
export async function getCard(
  setId: string,
  id: string,
): Promise<Card | undefined> {
  const { rows } = await pool.query<Card>(
    `SELECT id, question, answer
     FROM flashcards
     WHERE set_id = $1 AND id = $2`,
    [setId, id],
  );
  return rows[0];
}

// RETURNING sends back the new row, so there's no need to look it up.
export async function createCard(
  setId: string,
  { question, answer, createdBy }: CardInput & { createdBy: string },
): Promise<Card> {
  const { rows } = await pool.query<Card>(
    `INSERT INTO flashcards (set_id, question, answer, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING id, question, answer`,
    [setId, question, answer, createdBy],
  );
  return rows[0];
}

// Returns the changed card, or undefined if there was no such card.
export async function updateCard(
  setId: string,
  id: string,
  { question, answer }: CardInput,
): Promise<Card | undefined> {
  const { rows } = await pool.query<Card>(
    `UPDATE flashcards
     SET question = $3, answer = $4
     WHERE set_id = $1 AND id = $2
     RETURNING id, question, answer`,
    [setId, id, question, answer],
  );
  return rows[0];
}

// Returns false if there was no such card.
export async function deleteCard(setId: string, id: string): Promise<boolean> {
  const result = await pool.query(
    "DELETE FROM flashcards WHERE set_id = $1 AND id = $2",
    [setId, id],
  );
  return result.rowCount === 1;
}
