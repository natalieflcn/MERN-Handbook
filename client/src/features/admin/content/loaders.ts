import type { LoaderFunctionArgs } from "react-router";
import { notFound } from "../../../router/notFound";
import * as contentApi from "../../content/contentApi";
import type {
  Flashcard,
  Page,
  SetSummary,
  SubjectSummary,
} from "../../content/types";

// Loaders for the admin content pages under /admin/content. They read
// slugs from the URL (the content's `slug`, which follows renames), look
// the content up, and throw a 404 when it doesn't exist, so the pages only
// ever see valid data. Past the URL, everything works with ids.
//
// Lists come with page 1 only. The page number never goes in the URL: the
// lists fetch other pages themselves (usePagedList).

export const CONTENT_PATH = "/admin/content";

export interface SubjectsData {
  subjects: Page<SubjectSummary>;
}

export interface SubjectData {
  subject: SubjectSummary;
  sets: Page<SetSummary>;
}

export interface SetData {
  subject: SubjectSummary;
  set: SetSummary;
  cards: Page<Flashcard>;
}

export interface CardData {
  subject: SubjectSummary;
  set: SetSummary;
  card: Flashcard;
}

// /admin/content
export async function subjectsLoader(): Promise<SubjectsData> {
  return { subjects: await contentApi.listSubjects(1) };
}

async function loadSubject(subjectSlug: string): Promise<SubjectSummary> {
  const subject = await contentApi.findSubjectBySlug(subjectSlug);
  if (!subject) {
    throw notFound({
      message: "This subject doesn't exist.",
      back: { to: CONTENT_PATH, label: "Back to Subjects" },
    });
  }
  return subject;
}

async function loadSet(
  subjectSlug: string,
  setSlug: string,
): Promise<{ subject: SubjectSummary; set: SetSummary }> {
  const subject = await loadSubject(subjectSlug);
  const set = await contentApi.findSetBySlug(subject.id, setSlug);
  if (!set) {
    throw notFound({
      message: `This set doesn't exist in ${subject.name}.`,
      back: {
        to: `${CONTENT_PATH}/${subject.slug}`,
        label: `Back to ${subject.name}`,
      },
    });
  }
  return { subject, set };
}

// /admin/content/:subjectSlug, its edit page, and its New Set page.
export async function subjectLoader({
  params,
}: LoaderFunctionArgs): Promise<SubjectData> {
  const subject = await loadSubject(params.subjectSlug ?? "");
  return { subject, sets: await contentApi.listSets(subject.id, 1) };
}

// /admin/content/:subjectSlug/:setSlug, its edit page, and its New Card
// page.
// The set must belong to that subject.
export async function setLoader({
  params,
}: LoaderFunctionArgs): Promise<SetData> {
  const { subject, set } = await loadSet(
    params.subjectSlug ?? "",
    params.setSlug ?? "",
  );
  return {
    subject,
    set,
    cards: await contentApi.listCards(subject.id, set.id, 1),
  };
}

// /admin/content/:subjectSlug/:setSlug/cards/:cardId/edit (cards have no
// slug; their id is in the URL).
export async function cardLoader({
  params,
}: LoaderFunctionArgs): Promise<CardData> {
  const { subject, set } = await loadSet(
    params.subjectSlug ?? "",
    params.setSlug ?? "",
  );
  const card = await contentApi.getCard(
    subject.id,
    set.id,
    params.cardId ?? "",
  );
  if (!card) {
    throw notFound({
      message: `This card doesn't exist in ${set.title}.`,
      back: {
        to: `${CONTENT_PATH}/${subject.slug}/${set.slug}`,
        label: `Back to ${set.title}`,
      },
    });
  }
  return { subject, set, card };
}
