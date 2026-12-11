import { request, type ApiResponse } from "../../../services/apiClient";
import type { ListOptions, Page } from "../../content/types";

// The requests contentService and userService have in common.

// A list comes one page at a time.
type ApiPage<T> = ApiResponse<T[]> & { pagination: Omit<Page<T>, "items"> };

export async function getOne<T>(path: string): Promise<T> {
  const { data } = await request<ApiResponse<T>>(path);
  return data.data;
}

export async function getPage<T>(path: string): Promise<Page<T>> {
  const { data, pagination } = await request<ApiPage<T>>(path);
  return { ...pagination, items: data.data };
}

// Creates or changes something, and returns it as it is now.
export async function send<T>(
  method: "POST" | "PATCH",
  path: string,
  body: object,
): Promise<T> {
  const { data } = await request<ApiResponse<T>>(path, { method, body });
  return data.data;
}

// "query=loops&sort=name&direction=asc&page=2". URLSearchParams escapes
// the search, which can contain anything.
export function listQuery(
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
