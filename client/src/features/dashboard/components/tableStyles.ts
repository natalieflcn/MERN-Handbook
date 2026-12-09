// Cell classes shared by the dashboard's tables (see DashboardPanel).
export const cell = "px-4 py-3 align-middle";

// Header cells stay at the top while the rows scroll under them, so they
// need the panel's background. Their bottom line is a box shadow, not a
// border: a sticky cell's border scrolls away with the table, a shadow
// stays with the cell. Under the line, a soft shadow shows the rows
// passing beneath.
export const headCell =
  "sticky top-0 z-[1] whitespace-nowrap bg-surface-100 px-4 py-3 text-left font-mono text-[12px] font-normal tracking-[0.08em] text-muted-200 shadow-[inset_0_-1px_0_var(--color-line-200),0_6px_8px_-6px_rgb(0_0_0/0.8)]";

// A subject or set name that links to it. Underlined faintly so it reads
// as a link without hovering; green on hover.
export const textLink =
  "underline decoration-line-300 underline-offset-4 hover:text-green-0 hover:decoration-green-0 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

// Compact Study and Test buttons, for table rows and the subject tiles. Their own classes rather
// than buttonClass(), whose size and padding can't be overridden (see
// buttonStyles.ts). Same colors as the primary and secondary variants.
const rowButton =
  "inline-flex min-h-9 items-center justify-center rounded-[10px] px-4 text-[13px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 motion-safe:transition-colors";
export const rowButtonPrimary = `${rowButton} bg-green-100 text-dark-200 hover:bg-green-0`;
export const rowButtonSecondary = `${rowButton} border border-line-300 text-light-100 hover:border-muted-200 hover:bg-surface-200`;
// Delete in the admin content tables. The danger variant's colors (red-0
// on red-tint is 5.7:1).
export const rowButtonDanger = `${rowButton} cursor-pointer border border-red-edge bg-red-tint text-red-0 hover:border-red-0`;
