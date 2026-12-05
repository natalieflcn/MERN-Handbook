import {
  FiArrowRight,
  FiBookOpen,
  FiBriefcase,
  FiPlayCircle,
} from "react-icons/fi";
import ButtonLink from "../../../../components/ui/ButtonLink";
import FeatureIntro from "./FeatureIntro";

const RESOURCE_TYPES = [
  {
    Icon: FiBookOpen,
    title: "Documentation",
    description: "The official references worth bookmarking for every subject.",
  },
  {
    Icon: FiPlayCircle,
    title: "Tutorials & Courses",
    description: "Hand-picked walkthroughs for when a flashcard isn't enough.",
  },
  {
    Icon: FiBriefcase,
    title: "Job Boards",
    description:
      "Where to look for software engineering roles once you're ready.",
  },
];

function HomePageResources() {
  return (
    <section
      aria-labelledby="resources-heading"
      className="border-y border-line-100 bg-band"
    >
      <div className="page-container py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[560px]">
            <FeatureIntro
              eyebrow="04 · Resources"
              title="Go deeper, then go get the job."
              headingId="resources-heading"
              as="h2"
            >
              <p className="mt-4 text-muted-100">
                A curated list of documentation, tutorials and job boards we
                recommend, so you can sharpen your skills and strengthen your
                answers for the interview.
              </p>
            </FeatureIntro>
          </div>
          <ButtonLink to="/resources" variant="secondary">
            Browse Resources
            <FiArrowRight aria-hidden="true" className="size-[18px]" />
          </ButtonLink>
        </div>

        <ul className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-4">
          {RESOURCE_TYPES.map(({ Icon, title, description }) => (
            <li
              key={title}
              className="rounded-2xl border border-line-200 bg-surface-100 p-6"
            >
              <Icon aria-hidden="true" className="size-7 text-green-100" />
              <h3 className="mt-3.5 font-display text-[19px] font-semibold text-light-0">
                {title}
              </h3>
              <p className="mt-2 text-[15px] text-muted-100">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default HomePageResources;
