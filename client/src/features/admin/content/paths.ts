// Every admin content URL, in one place. Subjects and sets are named by
// their slug (which follows renames); cards by their id.
export const paths = {
  subjects: "/admin/content",
  newSubject: "/admin/content/new",
  subject: (subjectSlug: string) => `/admin/content/${subjectSlug}`,
  editSubject: (subjectSlug: string) => `/admin/content/${subjectSlug}/edit`,
  newSet: (subjectSlug: string) => `/admin/content/${subjectSlug}/new`,
  set: (subjectSlug: string, setSlug: string) =>
    `/admin/content/${subjectSlug}/${setSlug}`,
  editSet: (subjectSlug: string, setSlug: string) =>
    `/admin/content/${subjectSlug}/${setSlug}/edit`,
  newCard: (subjectSlug: string, setSlug: string) =>
    `/admin/content/${subjectSlug}/${setSlug}/cards/new`,
  editCard: (subjectSlug: string, setSlug: string, cardId: string) =>
    `/admin/content/${subjectSlug}/${setSlug}/cards/${cardId}/edit`,
};
