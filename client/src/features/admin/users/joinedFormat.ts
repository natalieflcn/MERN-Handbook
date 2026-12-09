// "December 9, 2026": how the Users pages show the date a student joined,
// matching Account Settings.
export const joinedFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});
