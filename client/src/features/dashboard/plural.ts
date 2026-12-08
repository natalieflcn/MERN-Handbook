// "1 day", "3 days". English only, like the rest of the app.
export const plural = (n: number, word: string) =>
  `${n} ${word}${n === 1 ? "" : "s"}`;
