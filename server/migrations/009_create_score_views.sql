-- A view is a saved SELECT that other queries can use like a table. It
-- stores no data, so it's always up to date.

-- One row per finished test, with its score: the average of its answers,
-- where a 4 is worth 100%, 3 is 80%, 2 is 60%, 1 is 40%, and an expired
-- question is 0%.
CREATE VIEW test_scores AS
SELECT test_sessions.id,
       test_sessions.user_id,
       test_sessions.set_id,
       test_sessions.subject_name,
       test_sessions.set_name,
       test_sessions.ended_at,
       COUNT(*)::int AS question_count,
       COUNT(*) FILTER (WHERE test_responses.expired)::int AS expired_count,
       COUNT(*) FILTER (WHERE test_responses.grade = 4)::int AS mastered_count,
       SUM(test_responses.clock_ms)::int AS clock_ms,
       ROUND(AVG(
         CASE WHEN test_responses.expired THEN 0
              ELSE 20 + 20 * test_responses.grade
         END
       ))::int AS score
FROM test_sessions
JOIN test_responses ON test_responses.test_session_id = test_sessions.id
GROUP BY test_sessions.id;

-- Each student's latest test on each set: the score that counts. Only sets
-- that students can still see. DISTINCT ON keeps the first row for each
-- student and set, and ORDER BY makes the newest test the first.
CREATE VIEW latest_scores AS
SELECT DISTINCT ON (test_scores.user_id, test_scores.set_id) test_scores.*
FROM test_scores
JOIN sets ON sets.id = test_scores.set_id
JOIN subjects ON subjects.id = sets.subject_id
WHERE sets.status = 'published' AND subjects.status = 'published'
ORDER BY test_scores.user_id,
         test_scores.set_id,
         test_scores.ended_at DESC,
         test_scores.id DESC;
