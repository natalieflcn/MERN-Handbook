// Looks shared by the auth pages and Account Settings.

// An inline text link, e.g. "Forgot password?" or "Sign up".
export const textLink =
  "rounded font-medium text-green-0 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

// Added to a submit button while its request runs. The button stays
// enabled (aria-disabled, not disabled) so it keeps keyboard focus;
// useAuthForm ignores a second submit in the meantime.
export const busy = "aria-disabled:cursor-wait aria-disabled:opacity-70";
