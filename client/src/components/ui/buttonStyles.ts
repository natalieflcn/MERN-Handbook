// Shared button looks, used by real <button>s (actions) and by ButtonLink
// (navigation), on the Home and Study pages alike. Pick the element for what
// it does; pick the variant for how it looks.
//
// Each variant sets its own size and padding, so no two classes in one list
// fight over the same property (Tailwind doesn't let the later class win).

export type ButtonVariant =
  "primary" | "secondary" | "reveal" | "danger" | "neutral";

const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[10px] font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  // Main call to action: Study, Create an account, Study This Set Again.
  primary: "px-6 text-base bg-green-100 text-dark-200 hover:bg-green-0",
  // Quieter companion action: Choose Another Set, Log in.
  secondary:
    "px-6 text-base border border-line-300 text-light-100 hover:border-muted-200 hover:bg-surface-200",
  // Full-width Reveal Answer button on a flashcard. The 2px outline is always
  // there; callers set its color (transparent, or green when it should show).
  reveal:
    "w-full text-[15px] border border-line-300 bg-surface-300 text-light-100 outline-2 outline-offset-2 hover:bg-dark-100",
  // Actions that destroy data: Delete Account, Delete this subject. The
  // red tint of FormAlert rather than a solid red, to sit with the dark
  // palette; red-0 on red-tint is 5.7:1. The border brightens on hover.
  danger:
    "px-6 text-base border border-red-edge bg-red-tint text-red-0 hover:border-red-0",
  // A filled gray beside a primary button: Edit Subject, Edit Set (from
  // the admin mockups). dark-200 on muted-200 is 6.8:1.
  neutral: "px-6 text-base bg-muted-200 text-dark-200 hover:bg-light-200",
};

// A compact outlined button, for table rows and page buttons (Test
// History's View Results, Pagination). Its own classes rather than
// buttonClass("secondary"), whose size and padding can't be overridden.
// aria-disabled rather than disabled, so a focused Next button that hits
// the last page keeps focus; aria-current="page" marks the page shown.
export const smallButton =
  "inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] border border-line-300 px-3 text-[13px] font-semibold text-light-100 hover:border-muted-200 hover:bg-surface-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-line-300 aria-disabled:hover:bg-transparent aria-[current=page]:border-green-100 aria-[current=page]:bg-green-tint aria-[current=page]:text-green-0 motion-safe:transition-colors";

export function buttonClass(
  variant: ButtonVariant = "primary",
  className = "",
): string {
  return `${base} ${BUTTON_VARIANTS[variant]} ${className}`;
}
