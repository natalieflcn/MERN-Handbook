import type { Grade } from "./leitner/leitner";

// Labels and colors for the 1–4 self-assessment scale, shared by the study
// session's grade buttons and stats. Colors match the landing page: 1 red,
// 2 orange, 3 light green, 4 green.

export interface GradeOption {
  value: Grade;
  // Short label, used on phones and in compact stats.
  label: string;
  // Full wording, used on larger screens.
  description: string;
  // What the grade does to the card, shown under the full wording (Study
  // session grade buttons and the landing page preview).
  effect: string;
  // Past-tense wording for the session summary: "Didn't understand 3 times".
  outcome: string;
  numberClass: string;
  // Solid fill for bars and history slots.
  fillClass: string;
  // Tinted panel for a grade that has been given.
  chipClass: string;
  // Tint shown on hover/keyboard focus. Every button starts neutral so no
  // grade looks pre-selected; enabled: skips disabled buttons.
  hoverClass: string;
  // The effect line's color while its grade button is hovered or focused: the
  // badge's hue, in a shade that stays readable on the tinted background.
  effectHoverClass: string;
}

export const GRADE_OPTIONS: GradeOption[] = [
  {
    value: 1,
    label: "Don't Know",
    description: "I don't understand this",
    effect: "Returns for review soonest",
    outcome: "Didn't understand",
    numberClass: "text-red-0",
    fillClass: "bg-red-100",
    chipClass: "border-red-edge bg-red-tint text-red-0",
    hoverClass:
      "enabled:hover:border-red-edge enabled:hover:bg-red-tint enabled:focus-visible:border-red-edge enabled:focus-visible:bg-red-tint",
    effectHoverClass:
      "group-enabled:group-hover:text-red-0 group-enabled:group-focus-visible:text-red-0",
  },
  {
    value: 2,
    label: "Shaky",
    description: "I understand this but can't recall it reliably",
    effect: "Returns for review sooner",
    outcome: "Couldn't recall reliably",
    numberClass: "text-orange-0",
    fillClass: "bg-orange-100",
    chipClass: "border-orange-200/50 bg-orange-200/10 text-orange-0",
    hoverClass:
      "enabled:hover:border-orange-200/50 enabled:hover:bg-orange-200/10 enabled:focus-visible:border-orange-200/50 enabled:focus-visible:bg-orange-200/10",
    effectHoverClass:
      "group-enabled:group-hover:text-orange-0 group-enabled:group-focus-visible:text-orange-0",
  },
  {
    value: 3,
    label: "Almost",
    description: "I know this but need sharper terminology",
    effect: "Returns for review later",
    outcome: "Needed sharper wording",
    numberClass: "text-green-0",
    fillClass: "bg-green-0",
    chipClass: "border-green-edge bg-green-tint text-green-0",
    hoverClass:
      "enabled:hover:border-green-edge enabled:hover:bg-green-tint enabled:focus-visible:border-green-edge enabled:focus-visible:bg-green-tint",
    effectHoverClass:
      "group-enabled:group-hover:text-green-0 group-enabled:group-focus-visible:text-green-0",
  },
  {
    value: 4,
    label: "Mastered",
    description: "I can explain this exactly like an engineer",
    effect: "Leaves the deck",
    outcome: "Explained it like an engineer",
    numberClass: "text-light-0",
    fillClass: "bg-green-100",
    chipClass: "border-green-100 bg-green-deep text-light-0",
    hoverClass:
      "enabled:hover:border-green-100 enabled:hover:bg-green-deep enabled:focus-visible:border-green-100 enabled:focus-visible:bg-green-deep",
    effectHoverClass:
      "group-enabled:group-hover:text-green-100 group-enabled:group-focus-visible:text-green-100",
  },
];

export function gradeOption(grade: Grade): GradeOption {
  return GRADE_OPTIONS[grade - 1];
}
