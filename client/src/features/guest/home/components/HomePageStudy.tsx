import ButtonLink from "../../../../components/ui/ButtonLink";
import FeatureIntro, { CheckList } from "./FeatureIntro";
import IllustrationPlaceholder from "./IllustrationPlaceholder";

// Also opens the "How it works" run of sections (Study, Test, Dashboard).
function HomePageStudy() {
  return (
    <section aria-labelledby="study-heading">
      <div className="page-container pt-28 text-center">
        <p className="font-mono text-[13px] tracking-[0.12em] text-green-0">HOW IT WORKS</p>
        <h2 className="mx-auto mt-3 max-w-[680px] font-display text-[clamp(2rem,4vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.025em] text-light-0">
          Study until it sticks. Test until you're sure. Track what's left.
        </h2>
      </div>

      <div className="page-container flex flex-wrap items-center gap-16 pt-18 pb-28">
        <div className="min-w-0 flex-[1_1_400px]">
          <FeatureIntro eyebrow="01 · Study Mode" title="Spend your time on what you don't know yet." headingId="study-heading">
            <p className="mt-4 text-muted-100">
              Study Mode is built on the Leitner system, a proven spaced-repetition method. Rate
              each card from 1 to 4: the ones you struggle with come back more often, and the
              ones you've mastered step aside.
            </p>
            <CheckList
              items={[
                "Browse a set freely, or start a focused study session",
                "Sessions start from your latest test results when you're signed in",
                "Free for everyone, with no account required",
              ]}
            />
            <ButtonLink to="/study" variant="secondary" className="mt-7">
              Try a study session
            </ButtonLink>
          </FeatureIntro>
        </div>
        <IllustrationPlaceholder className="flex-[1_1_440px]" />
      </div>
    </section>
  );
}

export default HomePageStudy;
