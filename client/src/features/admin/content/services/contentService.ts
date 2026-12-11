import { request, type ApiResponse } from "../../../../services/apiClient";
import type {
  CardInput,
  Flashcard,
  ListOptions,
  Page,
  SetInput,
  SetListOptions,
  SetSummary,
  SetUpdate,
  SubjectInput,
  SubjectListOptions,
  SubjectSummary,
  SubjectUpdate,
} from "../../../content/types";

// For admins: managing subjects, sets and cards, drafts included. Subjects
// and sets are named by their slugs, and cards by their id.

// A list comes one page at a time.
type ApiPage<T> = ApiResponse<T[]> & { pagination: Omit<Page<T>, "items"> };

// ---- Subjects ---------------------------------------------------------

export async function getSubjects(
  page: number,
  options: SubjectListOptions,
): Promise<Page<SubjectSummary>> {
  return getPage(`${subjectsPath}?${listQuery(page, options)}`);
}

export async function getSubject(subjectSlug: string): Promise<SubjectSummary> {
  return getOne(subjectPath(subjectSlug));
}

// Always starts as a draft.
export async function createSubject({
  name,
  description,
}: SubjectInput): Promise<SubjectSummary> {
  return send("POST", subjectsPath, { name, description });
}

// A new name can change the slug, so use the one in the response.
export async function updateSubject(
  subjectSlug: string,
  update: SubjectUpdate,
): Promise<SubjectSummary> {
  return send("PATCH", subjectPath(subjectSlug), update);
}

// Its sets and cards are deleted too.
export async function deleteSubject(subjectSlug: string): Promise<void> {
  await request(subjectPath(subjectSlug), { method: "DELETE" });
}

// ---- Sets -------------------------------------------------------------

export async function getSets(
  subjectSlug: string,
  page: number,
  options: SetListOptions,
): Promise<Page<SetSummary>> {
  return getPage(`${setsPath(subjectSlug)}?${listQuery(page, options)}`);
}

export async function getSet(
  subjectSlug: string,
  setSlug: string,
): Promise<SetSummary> {
  return getOne(setPath(subjectSlug, setSlug));
}

// Always starts as a draft.
export async function createSet(
  subjectSlug: string,
  { name, description }: SetInput,
): Promise<SetSummary> {
  return send("POST", setsPath(subjectSlug), { name, description });
}

// As with subjects, the slug can change.
export async function updateSet(
  subjectSlug: string,
  setSlug: string,
  update: SetUpdate,
): Promise<SetSummary> {
  return send("PATCH", setPath(subjectSlug, setSlug), update);
}

// Its cards are deleted too.
export async function deleteSet(
  subjectSlug: string,
  setSlug: string,
): Promise<void> {
  await request(setPath(subjectSlug, setSlug), { method: "DELETE" });
}

// ---- Cards ------------------------------------------------------------

export async function getCards(
  subjectSlug: string,
  setSlug: string,
  page: number,
): Promise<Page<Flashcard>> {
  return getPage(`${cardsPath(subjectSlug, setSlug)}?page=${page}`);
}

export async function getCard(
  subjectSlug: string,
  setSlug: string,
  cardId: string,
): Promise<Flashcard> {
  return getOne(cardPath(subjectSlug, setSlug, cardId));
}

// Added at the end of the set. Fails if the set is full.
export async function createCard(
  subjectSlug: string,
  setSlug: string,
  input: CardInput,
): Promise<Flashcard> {
  return send("POST", cardsPath(subjectSlug, setSlug), input);
}

export async function updateCard(
  subjectSlug: string,
  setSlug: string,
  cardId: string,
  input: CardInput,
): Promise<Flashcard> {
  return send("PATCH", cardPath(subjectSlug, setSlug, cardId), input);
}

export async function deleteCard(
  subjectSlug: string,
  setSlug: string,
  cardId: string,
): Promise<void> {
  await request(cardPath(subjectSlug, setSlug, cardId), { method: "DELETE" });
}

// ---- Helpers ----------------------------------------------------------

async function getOne<T>(path: string): Promise<T> {
  const { data } = await request<ApiResponse<T>>(path);
  return data.data;
}

async function getPage<T>(path: string): Promise<Page<T>> {
  const { data, pagination } = await request<ApiPage<T>>(path);
  return { ...pagination, items: data.data };
}

// Creates or changes something, and returns it as it is now.
async function send<T>(
  method: "POST" | "PATCH",
  path: string,
  body: object,
): Promise<T> {
  const { data } = await request<ApiResponse<T>>(path, { method, body });
  return data.data;
}

// "query=loops&sort=name&direction=asc&page=2". URLSearchParams escapes
// the search, which can contain anything.
function listQuery(
  page: number,
  { query, sort, direction }: ListOptions<string>,
): string {
  return new URLSearchParams({
    query,
    sort,
    direction,
    page: String(page),
  }).toString();
}

const subjectsPath = "/admin/subjects";

function subjectPath(subjectSlug: string) {
  return `${subjectsPath}/${encodeURIComponent(subjectSlug)}`;
}

function setsPath(subjectSlug: string) {
  return `${subjectPath(subjectSlug)}/sets`;
}

function setPath(subjectSlug: string, setSlug: string) {
  return `${setsPath(subjectSlug)}/${encodeURIComponent(setSlug)}`;
}

function cardsPath(subjectSlug: string, setSlug: string) {
  return `${setPath(subjectSlug, setSlug)}/cards`;
}

function cardPath(subjectSlug: string, setSlug: string, cardId: string) {
  return `${cardsPath(subjectSlug, setSlug)}/${encodeURIComponent(cardId)}`;
}
