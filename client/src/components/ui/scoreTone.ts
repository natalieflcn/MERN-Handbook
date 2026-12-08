// Colors for a percentage score, in five bands from the grade palette: the
// two greens of grades 4 and 3, the orange of grade 2, then two reds. Used
// wherever a score is drawn (donuts and bars), which always show the
// percentage as text too, so color is never the only way to read it.
export function scoreTone(score: number) {
  if (score >= 90) return { bar: "bg-green-100", stroke: "stroke-green-100" };
  if (score >= 70) return { bar: "bg-green-0", stroke: "stroke-green-0" };
  if (score >= 60) return { bar: "bg-orange-100", stroke: "stroke-orange-100" };
  if (score >= 40) return { bar: "bg-red-0", stroke: "stroke-red-0" };
  return { bar: "bg-red-100", stroke: "stroke-red-100" };
}
