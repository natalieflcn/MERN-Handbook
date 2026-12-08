// The one source of colors for a percentage score: donuts, score bars, the
// test history table, and later the dashboard. Always shown with the
// percentage as text, so color is never the only way to read a score.
//
// Six bands, saturated red to saturated green. Their edges sit where a test
// made of a single grade lands (4 = 100%, 3 = 80%, 2 = 60%, 1 = 40%):
//   90–100  saturated green  mostly Mastered
//   80–89   light green      at least an Almost average
//   70–79   yellow           between Shaky and Almost
//   60–69   orange           around Shaky
//   40–59   lighter red      between Don't Know and Shaky
//   0–39    saturated red    below an all-Don't Know test: only reachable
//                            with expired questions (0%)
//
// Class names are written out in full so Tailwind can find them.
// `text` colors the number itself. red-100 is only 3.7:1 on a panel, so it's
// for large text (19px bold or bigger), where 3:1 is enough.

export interface ScoreTone {
  bar: string;
  stroke: string;
  text: string;
}

// Highest band first; a score takes the first band whose `min` it reaches.
const BANDS: { min: number; tone: ScoreTone }[] = [
  {
    min: 90,
    tone: {
      bar: "bg-green-100",
      stroke: "stroke-green-100",
      text: "text-green-100",
    },
  },
  {
    min: 80,
    tone: { bar: "bg-green-0", stroke: "stroke-green-0", text: "text-green-0" },
  },
  {
    min: 70,
    tone: {
      bar: "bg-yellow-100",
      stroke: "stroke-yellow-100",
      text: "text-yellow-100",
    },
  },
  {
    min: 60,
    tone: {
      bar: "bg-orange-100",
      stroke: "stroke-orange-100",
      text: "text-orange-100",
    },
  },
  {
    min: 40,
    tone: { bar: "bg-red-0", stroke: "stroke-red-0", text: "text-red-0" },
  },
  {
    min: 0,
    tone: { bar: "bg-red-100", stroke: "stroke-red-100", text: "text-red-100" },
  },
];

export function scoreTone(score: number): ScoreTone {
  return (BANDS.find((b) => score >= b.min) ?? BANDS[BANDS.length - 1]).tone;
}
