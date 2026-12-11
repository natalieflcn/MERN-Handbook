import { pool } from "../config/db.ts";

// The queries about finished study sessions.

interface NewStudySession {
  userId: string;
  setId: string;
  cardCount: number;
  startedAt: Date;
  endedAt: Date;
}

export async function createStudySession({
  userId,
  setId,
  cardCount,
  startedAt,
  endedAt,
}: NewStudySession) {
  const { rows } = await pool.query(
    `INSERT INTO study_sessions
       (user_id, set_id, card_count, started_at, ended_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id,
               card_count AS "cardCount",
               started_at AS "startedAt",
               ended_at AS "endedAt"`,
    [userId, setId, cardCount, startedAt, endedAt],
  );
  return rows[0];
}
