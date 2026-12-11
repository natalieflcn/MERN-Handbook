// The only file that calls fetch. Components call the services in their
// feature's services/ folder (e.g. authService.login), and the services
// call `request`.

// Set in client/.env.
const API_URL = import.meta.env.VITE_API_URL;

// Thrown when a request fails. `status` is the HTTP status code, or 0 if
// the server couldn't be reached. `field` names the form field the message
// belongs to (e.g. "email"); without one, it's about the whole form.
export class ApiError extends Error {
  status: number;
  field?: string;

  constructor(message: string, status: number, field?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.field = field;
  }
}

// What to do when the API says nobody is logged in (401), e.g. because the
// login expired. AuthProvider sets this.
let handleLoggedOut = () => {};

export function onLoggedOut(handler: () => void) {
  handleLoggedOut = handler;
}

interface Options {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  // Sent as JSON.
  body?: object;
  // On a 401, only throw: don't make the user a guest, which would leave
  // the page they're on.
  stayOnLoggedOut?: boolean;
}

// Sends a request and returns the JSON the API responds with, or undefined
// for a 204 (no content). `path` starts after /api/v1, e.g. "/subjects".
//
// `T` is the shape of that JSON. TypeScript can't check it, so it has to
// match docs/devnotes/api-design.md.
export async function request<T>(
  path: string,
  { method = "GET", body, stayOnLoggedOut = false }: Options = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include", // sends the login cookie
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    // fetch only rejects if there was no response at all.
    throw new ApiError(
      "Couldn't reach the server. Check your connection and try again.",
      0,
    );
  }

  if (response.status === 204) return undefined as T;

  // Not JSON if, say, a proxy responded instead of the API.
  const json = await response.json().catch(() => null);

  if (!response.ok || json === null) {
    if (response.status === 401 && !stayOnLoggedOut) handleLoggedOut();
    throw new ApiError(
      json?.message ?? "Something went wrong. Please try again.",
      response.status,
      json?.field,
    );
  }
  return json;
}

// The API wraps what it sends: { status: "success", data: { data: … } }.
export interface ApiResponse<T> {
  data: { data: T };
}
