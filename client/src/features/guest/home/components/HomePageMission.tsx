const TOPICS = [
  { tag: "JS", name: "JavaScript", concepts: "Closures · hoisting · promises" },
  { tag: "RE", name: "React.js", concepts: "Hooks · props · rendering" },
  { tag: "ND", name: "Node.js", concepts: "Event loop · modules · streams" },
  { tag: "EX", name: "Express.js", concepts: "Routing · middleware · errors" },
  { tag: "DB", name: "MongoDB", concepts: "Documents · indexes · queries" },
  { tag: "MG", name: "Mongoose", concepts: "Schemas · models · validation" },
];

function HomePageMission() {
  return (
    <section aria-labelledby="topics-heading" className="border-y border-line-100 bg-band">
      <div className="page-container py-24 text-center">
        <p className="font-mono text-[13px] tracking-[0.12em] text-green-0">WHAT YOU'LL COVER</p>
        <h2
          id="topics-heading"
          className="mx-auto mt-3 max-w-[720px] font-display text-[clamp(1.875rem,3.6vw,2.5rem)] leading-[1.12] font-bold tracking-[-0.02em] text-light-0"
        >
          Practice the concepts interviewers actually ask about.
        </h2>
        <p className="mx-auto mt-4 max-w-[600px] text-muted-100">
          Flashcards are organized by subject and set, so you can drill one topic before a
          phone screen or sweep the whole stack before an onsite.
        </p>

        <ul
          aria-label="Subjects covered"
          className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-3 text-left"
        >
          {TOPICS.map((topic) => (
            <li
              key={topic.name}
              className="flex items-center gap-3.5 rounded-[14px] border border-line-200 bg-surface-100 p-[18px]"
            >
              <span
                aria-hidden="true"
                className="grid size-11 flex-none place-items-center rounded-[10px] border border-green-edge bg-green-tint font-mono text-[13px] font-medium text-green-0"
              >
                {topic.tag}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-[17px] font-semibold text-light-0">
                  {topic.name}
                </span>
                <span className="block text-sm text-muted-200">{topic.concepts}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default HomePageMission;
