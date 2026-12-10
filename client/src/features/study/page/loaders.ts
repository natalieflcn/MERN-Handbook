import type { LoaderFunctionArgs } from "react-router";
import { notFound } from "../../../router/notFound";
import { SUBJECTS, findSubject } from "../data/mockStudyData";
import type { FlashcardSet, Subject } from "../types";

// Route loaders for pages that pick content by URL: Study (/study/...) and
// Test (/test/...). They read the ids from the URL, look the content up, and
// throw a 404 when it doesn't exist, so the pages themselves only ever see
// valid data. With a backend these become API calls.

export interface SubjectsData {
  subjects: Subject[];
}

export interface SubjectData {
  subject: Subject;
}

export interface SetData {
  subject: Subject;
  set: FlashcardSet;
}

// One pair of loaders per section. `basePath` ("/study" or "/test") only
// decides where a 404's "Back to …" link goes, so it stays in the section.
export function contentLoaders(basePath: string) {
  // <base>/:subjectId.
  function subjectLoader({ params }: LoaderFunctionArgs): SubjectData {
    const subject = findSubject(params.subjectId ?? "");
    if (!subject) {
      throw notFound({
        message: "This subject doesn't exist.",
        back: { to: basePath, label: "Back to all subjects" },
      });
    }
    return { subject };
  }

  // <base>/:subjectId/:setId and the pages under it. The set must belong to
  // that subject, so a set id under the wrong subject is a 404 too.
  function setLoader({ params }: LoaderFunctionArgs): SetData {
    const subject = findSubject(params.subjectId ?? "");
    const set = subject?.sets.find((s) => s.id === params.setId);
    if (!subject || !set) {
      throw notFound({
        message: subject
          ? `This set doesn't exist in ${subject.name}.`
          : "This subject doesn't exist.",
        back: subject
          ? {
              to: `${basePath}/${subject.id}`,
              label: `Back to ${subject.name} sets`,
            }
          : { to: basePath, label: "Back to all subjects" },
      });
    }
    return { subject, set };
  }

  return { subjectLoader, setLoader };
}

// <base> itself (/study, /test): every subject. The same for both sections.
export function subjectsLoader(): SubjectsData {
  return { subjects: SUBJECTS };
}
