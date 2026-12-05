import ButtonLink from "../../../../components/ui/ButtonLink";
import FeatureIntro, { CheckList } from "./FeatureIntro";
import IllustrationPlaceholder from "./IllustrationPlaceholder";

// Also opens the "How it works" run of sections (Study, Test, Dashboard).
function HomePageStudy() {
  return (
    <section aria-labelledby="study-heading">
      <div className="page-container flex flex-wrap items-center gap-16 pt-18 pb-28">
        <div className="min-w-0 flex-[1_1_400px]">
          <FeatureIntro
            eyebrow="01 · Study Mode"
            title="Study until it sticks."
            headingId="study-heading"
          >
            <p className="mt-4 text-muted-100">
              Study Mode is built on the Leitner system, a proven
              spaced-repetition method.
            </p>
            <p className="mt-4 text-muted-100">
              After you review a question, rate each card from 1 to 4.
            </p>
            <p className="mt-4 text-muted-100">
              The questions you struggle with will appear more often in the
              deck, while the ones you've mastered are shuffled out.
            </p>
            <CheckList
              items={[
                "Available for everyone, with no account required",
                "Sign up to browse concepts outside of Study Mode",
                "Flashcards can accomodate your strengths and weaknesses recorded in test results",
              ]}
            />
            <ButtonLink to="/study" variant="secondary" className="mt-7">
              Start Studying Now
            </ButtonLink>
          </FeatureIntro>
        </div>
        <IllustrationPlaceholder className="flex-[1_1_440px]" />
      </div>
    </section>
  );
}

export default HomePageStudy;
