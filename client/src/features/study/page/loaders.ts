import type {
  LoaderFunctionArgs,
  ShouldRevalidateFunctionArgs,
} from "react-router";
import { notFound, type NotFoundDetails } from "../../../router/notFound";
import { ApiError } from "../../../services/apiClient";
import * as studyService from "../services/studyService";
import type {
  Flashcard,
  FlashcardSet,
  StudyFlashcard,
  Subject,
  SubjectRef,
} from "../types";

// Route loaders for pages that pick content by URL: Study (/study/...) and
// Test (/test/...). They read the slugs from the URL and fetch the content,
// throwing a 404 when it doesn't exist, so the pages themselves only ever
// see valid data.

export interface SubjectsData {
  subjects: Subject[];
}

export interface SubjectData {
  subject: Subject;
}

export interface SetData {
  subject: SubjectRef;
  set: FlashcardSet;
}

// A set with its cards to browse (guests only get the first few).
export interface SetOverviewData extends SetData {
  cards: Flashcard[];
}

// A set with all its cards, for a study session or a test.
export interface SetSessionData extends SetData {
  cards: StudyFlashcard[];
}

// The sidebar, and /study and /test themselves: every subject.
export async function subjectsLoader(): Promise<SubjectsData> {
  return { subjects: await studyService.getSubjects() };
}

// The loaders for one section. `basePath` ("/study" or "/test") only
// decides where a 404's "Back to …" link goes, so it stays in the section.
export function contentLoaders(basePath: string) {
  const backToSubjects = { to: basePath, label: "Back to all subjects" };
  const noSet = { message: "This set doesn't exist.", back: backToSubjects };

  // <base>/:subjectSlug.
  async function subjectLoader({
    params,
  }: LoaderFunctionArgs): Promise<SubjectData> {
    const subject = await or404(studyService.getSubject(params.subjectSlug!), {
      message: "This subject doesn't exist.",
      back: backToSubjects,
    });
    return { subject };
  }

  // <base>/:subjectSlug/:setSlug: a set without its cards.
  function setLoader({ params }: LoaderFunctionArgs): Promise<SetData> {
    return or404(
      studyService.getSet(params.subjectSlug!, params.setSlug!),
      noSet,
    );
  }

  // The same, with its cards to browse.
  async function setOverviewLoader({
    params,
  }: LoaderFunctionArgs): Promise<SetOverviewData> {
    const slugs = [params.subjectSlug!, params.setSlug!] as const;
    const [data, cards] = await or404(
      Promise.all([
        studyService.getSet(...slugs),
        studyService.getCards(...slugs),
      ]),
      noSet,
    );
    return { ...data, cards };
  }

  // <base>/:subjectSlug/:setSlug/session: a set with all its cards. One
  // with no cards yet can't be studied or tested.
  async function sessionLoader({
    params,
  }: LoaderFunctionArgs): Promise<SetSessionData> {
    const slugs = [params.subjectSlug!, params.setSlug!] as const;
    const [data, cards] = await or404(
      Promise.all([
        studyService.getSet(...slugs),
        studyService.getStudyCards(...slugs),
      ]),
      noSet,
    );
    if (cards.length === 0) {
      throw notFound({
        message: "This set doesn't have any questions yet.",
        back: {
          to: `${basePath}/${data.subject.slug}`,
          label: `Back to ${data.subject.name}`,
        },
      });
    }
    return { ...data, cards };
  }

  return { subjectLoader, setLoader, setOverviewLoader, sessionLoader, noSet };
}

// Searching and sorting a list only changes the URL's ?q=&sort=&dir=, and
// happens in the browser, so there's nothing to fetch again.
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  const onlySearchChanged =
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.search !== nextUrl.search;
  return onlySearchChanged ? false : defaultShouldRevalidate;
}

// Turns the API's 404 into our Not Found page. Other errors are left alone,
// and RouteError shows them.
export async function or404<T>(
  response: Promise<T>,
  details: NotFoundDetails,
): Promise<T> {
  try {
    return await response;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) throw notFound(details);
    throw err;
  }
}
