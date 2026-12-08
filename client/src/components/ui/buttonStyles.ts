// Shared button looks, used by real <button>s (actions) and by ButtonLink
// (navigation), on the Home and Study pages alike. Pick the element for what
// it does; pick the variant for how it looks.
//
// Each variant sets its own size and padding, so no two classes in one list
// fight over the same property (Tailwind doesn't let the later class win).

export type ButtonVariant = "primary" | "secondary" | "reveal" | "danger";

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
  // Actions that destroy data: Delete Account. White on red-100 is 4.9:1.
  danger: "px-6 text-base bg-red-100 text-light-0 hover:bg-red-200",
};

export function buttonClass(
  variant: ButtonVariant = "primary",
  className = "",
): string {
  return `${base} ${BUTTON_VARIANTS[variant]} ${className}`;
}
