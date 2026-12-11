// Looks shared by the auth pages and Account Settings.

// An inline text link, e.g. "Forgot password?" or "Sign up".
export const textLink =
  "rounded font-medium text-green-0 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

// A text input (FormField), also used by the admin content forms' fields.
export const input =
  "min-h-11 w-full rounded-[10px] border border-line-300 bg-surface-200 px-3.5 text-[15px] text-light-0 hover:border-muted-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-invalid:border-red-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line-300 motion-safe:transition-colors";

// Added to a submit button while its request runs. The button stays
// enabled (aria-disabled, not disabled) so it keeps keyboard focus;
// useAuthForm ignores a second submit in the meantime.
export const busy = "aria-disabled:cursor-wait aria-disabled:opacity-70";

// The login and signup forms' fields and button, disabled together while
// the server can't be reached (see ServerDownNotice).
export const formFields =
  "flex flex-col gap-5 disabled:[&_button[type=submit]]:cursor-not-allowed disabled:[&_button[type=submit]]:opacity-50";
