import GlowDot from "./GlowDot";

interface Topic {
  tag: string;
  name: string;
  concepts: string;
}

// Each row needs enough cards that one copy of it is wider than the screen
// (7 cards ≈ 2,180px), or a gap would show before the loop repeats.
const TOP_ROW: Topic[] = [
  { tag: "JS", name: "JavaScript", concepts: "Closures · Hoisting · Promises" },
  { tag: "TS", name: "TypeScript", concepts: "Types · Generics · Narrowing" },
  { tag: "RE", name: "React.js", concepts: "Hooks · Props · Components" },
  {
    tag: "CSS",
    name: "CSS",
    concepts: "Specificity · Flexbox · Grid",
  },
  {
    tag: "DOM",
    name: "Browser & DOM",
    concepts: "Events · Rendering · Storage",
  },
  { tag: "GiT", name: "Git", concepts: "Branching · Merging · Rebasing" },
  { tag: "QA", name: "Testing", concepts: "Unit Tests · Mocks · Coverage" },
];

const BOTTOM_ROW: Topic[] = [
  { tag: "ND", name: "Node.js", concepts: "Event Loop · Modules · Streams" },
  { tag: "EXP", name: "Express.js", concepts: "Routing · Middleware · Errors" },
  { tag: "DB", name: "MongoDB", concepts: "Documents · Indexes · Queries" },
  { tag: "MG", name: "Mongoose", concepts: "Schemas · Models · Validation" },
  { tag: "PG", name: "PostgreSQL", concepts: "Joins · Indexes · Transactions" },
  {
    tag: "API",
    name: "REST APIs",
    concepts: "Methods · Status Codes · CRUD",
  },
  { tag: "AU", name: "Authentication", concepts: "Sessions · JWTs · Hashing" },
];

function TopicCard({ topic }: { topic: Topic }) {
  return (
    <div className="flex w-[310px] flex-none items-center gap-3.5 rounded-[14px] border border-line-200 bg-surface-100 p-[18px] text-left">
      <span className="grid size-11 flex-none place-items-center rounded-[10px] border border-green-edge bg-green-tint font-mono text-[13px] font-medium text-green-0">
        {topic.tag}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[17px] font-semibold text-light-0">
          {topic.name}
        </span>
        <span className="block text-sm text-muted-200">{topic.concepts}</span>
      </span>
    </div>
  );
}

interface MarqueeRowProps {
  topics: Topic[];
  direction: "left" | "right";
}

// One endlessly scrolling row. The topics are rendered twice so the loop is
// seamless (see the marquee keyframes in index.css). Hovering pauses the row
// so a card can be read.
//
// With reduced motion turned on, the row doesn't move: the second copy is
// hidden and the cards wrap onto centered lines instead.
function MarqueeRow({ topics, direction }: MarqueeRowProps) {
  const animation =
    direction === "left"
      ? "motion-safe:animate-marquee-left"
      : "motion-safe:animate-marquee-right";

  return (
    <div className="group overflow-hidden">
      <div
        className={`flex w-max  motion-reduce:w-full motion-reduce:justify-center ${animation} `}
      >
        {[0, 1].map((copy) => (
          // pr-3 matches gap-3, so the space between the two copies equals
          // the space between cards and the -50% shift lands exactly.
          <div
            key={copy}
            className={`flex gap-4 pr-4 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:px-6 ${
              copy === 1 ? "motion-reduce:hidden" : ""
            }`}
          >
            {topics.map((topic) => (
              <TopicCard key={topic.name} topic={topic} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function HomePageMission() {
  return (
    <section
      aria-labelledby="topics-heading"
      className="border-y border-line-100 bg-band py-24"
    >
      <div className="page-container text-center">
        <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-green-edge bg-green-tint px-3 py-1.5 font-mono text-[13px] text-green-0">
          <GlowDot /> OUR MISSION
        </p>
        <h2
          id="topics-heading"
          className="mx-auto mt-3 max-w-[720px] font-display text-[clamp(1.875rem,3.6vw,2.5rem)] leading-[1.12] font-bold tracking-[-0.02em] text-light-0"
        >
          Rehearse the concepts interviewers will remember you for.
        </h2>
        <p className="mx-auto mt-4 max-w-[700px] text-muted-100">
          Flashcards are categorized by subjects and sets, so you can put your
          knowledge to the test. Go beyond writing code and gain the confidence
          to explain how it works.
        </p>
      </div>

      {/* Screen readers get one plain list. The moving rows below repeat
          every card, so they're hidden from assistive technology. */}
      <ul className="sr-only" aria-label="Subjects covered">
        {[...TOP_ROW, ...BOTTOM_ROW].map((topic) => (
          <li key={topic.name}>
            {topic.name}: {topic.concepts}
          </li>
        ))}
      </ul>

      {/* Full-bleed, capped at 1920px, with the edges faded out so cards
          drift in and out of view instead of being cut off. */}
      <div
        aria-hidden="true"
        className="mx-auto mt-12 flex max-w-[1920px] flex-col gap-4 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] motion-reduce:[mask-image:none]"
      >
        <MarqueeRow topics={TOP_ROW} direction="right" />
        <MarqueeRow topics={BOTTOM_ROW} direction="left" />
      </div>
    </section>
  );
}

export default HomePageMission;
