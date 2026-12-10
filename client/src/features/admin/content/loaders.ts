import type { LoaderFunctionArgs } from "react-router";
import { parseListQuery } from "../../../hooks/useListQuery";
import { notFound } from "../../../router/notFound";
import * as contentApi from "../../content/contentApi";
import type {
  Flashcard,
  Page,
  SetListOptions,
  SetSummary,
  SubjectListOptions,
  SubjectSummary,
} from "../../content/types";
import { SET_SORTS, SUBJECT_SORTS } from "./sortOptions";

// Loaders for the admin content pages under /admin/content. They read
// slugs from the URL (the content's `slug`, which follows renames), look
// the content up, and throw a 404 when it doesn't exist, so the pages only
// ever see valid data. Past the URL, everything works with ids.
//
// Lists come with page 1 only. The page number never goes in the URL: the
// lists fetch other pages themselves (usePagedList). The Subjects and Sets
// lists' search and sort do go in the URL (?q=&sort=&dir=, see
// useListQuery): React Router runs the loader again whenever they change,
// and the loader returns the options it read.

export const CONTENT_PATH = "/admin/content";

export interface SubjectsData {
  subjects: Page<SubjectSummary>;
  options: SubjectListOptions;
}

export interface SubjectData {
  subject: SubjectSummary;
  sets: Page<SetSummary>;
  options: SetListOptions;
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

// /admin/content?q=&sort=&dir=
export async function subjectsLoader({
  request,
}: LoaderFunctionArgs): Promise<SubjectsData> {
  const options = parseListQuery(
    new URL(request.url).searchParams,
    SUBJECT_SORTS,
  );
  return { subjects: await contentApi.listSubjects(1, options), options };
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

// /admin/content/:subjectSlug?q=&sort=&dir=, its edit page, and its New
// Set page (which have no search, so they get the first page A–Z).
export async function subjectLoader({
  params,
  request,
}: LoaderFunctionArgs): Promise<SubjectData> {
  const subject = await loadSubject(params.subjectSlug ?? "");
  const options = parseListQuery(new URL(request.url).searchParams, SET_SORTS);
  return {
    subject,
    sets: await contentApi.listSets(subject.id, 1, options),
    options,
  };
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
