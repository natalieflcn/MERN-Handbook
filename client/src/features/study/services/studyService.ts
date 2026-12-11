import { request, type ApiResponse } from "../../../services/apiClient";
import type {
  Flashcard,
  FlashcardSet,
  StudyFlashcard,
  Subject,
  SubjectRef,
} from "../types";

// Published subjects, sets and cards, and finished study sessions. Subjects
// and sets are named by their slugs.

// Every subject, with its sets.
export async function getSubjects(): Promise<Subject[]> {
  const { data } = await request<ApiResponse<Subject[]>>("/subjects");
  return data.data;
}

// One subject, with its sets.
export async function getSubject(subjectSlug: string): Promise<Subject> {
  const { data } = await request<ApiResponse<Subject>>(
    `/subjects/${encodeURIComponent(subjectSlug)}`,
  );
  return data.data;
}

// One set, and the subject it's in.
export async function getSet(
  subjectSlug: string,
  setSlug: string,
): Promise<{ subject: SubjectRef; set: FlashcardSet }> {
  const { data } = await request<
    ApiResponse<FlashcardSet & { subjectSlug: string; subjectName: string }>
  >(setPath(subjectSlug, setSlug));

  const { subjectSlug: slug, subjectName: name, ...set } = data.data;
  return { subject: { slug, name }, set };
}

// A set's cards, to browse: all of them for a logged-in user, the first
// three for a guest.
export async function getCards(
  subjectSlug: string,
  setSlug: string,
): Promise<Flashcard[]> {
  const { data } = await request<ApiResponse<Flashcard[]>>(
    `${setPath(subjectSlug, setSlug)}/cards`,
  );
  return data.data;
}

// All of a set's cards, for a study session or a test.
export async function getStudyCards(
  subjectSlug: string,
  setSlug: string,
): Promise<StudyFlashcard[]> {
  const { data } = await request<ApiResponse<StudyFlashcard[]>>(
    `${setPath(subjectSlug, setSlug)}/cards/study`,
  );
  return data.data;
}

// Students only: saves that they finished studying a set, for their
// Dashboard's study calendar. Times are in ms since the epoch.
export async function saveStudySession(
  subjectSlug: string,
  setSlug: string,
  times: { startedAt: number; endedAt: number },
): Promise<void> {
  await request(`${setPath(subjectSlug, setSlug)}/study-sessions`, {
    method: "POST",
    body: times,
  });
}

function setPath(subjectSlug: string, setSlug: string) {
  return `/subjects/${encodeURIComponent(subjectSlug)}/sets/${encodeURIComponent(setSlug)}`;
}
