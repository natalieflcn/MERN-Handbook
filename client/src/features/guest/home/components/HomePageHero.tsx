import { FiArrowRight } from "react-icons/fi";
import ButtonLink from "../../../../components/ui/ButtonLink";
import HeroFlashcard from "./HeroFlashcard";

function HomePageHero() {
  return (
    <section aria-labelledby="hero-heading">
      <div className="page-container flex flex-wrap items-center gap-16 py-24">
        <div className="min-w-0 flex-[1_1_460px]">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-green-edge bg-green-tint px-3 py-1.5 font-mono text-[13px] text-green-0">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-green-100"
            />
            INTERVIEW PREP FOR FULL-STACK DEVELOPERS
          </p>
          <h1
            id="hero-heading"
            className="font-display text-[clamp(2.5rem,6vw,4rem)] leading-[1.05] font-bold tracking-[-0.025em] text-light-0"
          >
            Walk in ready. Walk out hired.
          </h1>
          <p className="mt-6 max-w-[520px] text-[19px] text-muted-100">
            SWE Handbook transforms the concepts interviewers ask about into
            flashcards –– spaced-repetition study sessions and timed self-tests.
          </p>
          <p className="mt-6 max-w-[520px] text-[19px] text-muted-100">
            {" "}
            Everything you need, in one place.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink to="/study">
              Start studying for free
              <FiArrowRight aria-hidden="true" className="size-[18px]" />
            </ButtonLink>
            <ButtonLink to="/signup" variant="secondary">
              Create an account
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-muted-200">
            No account needed to study. Sign up to review concepts, unlock
            tests, and track your performance.
          </p>
        </div>

        <div className="min-w-0 flex-[1_1_400px]">
          <HeroFlashcard />
        </div>
      </div>
    </section>
  );
}

export default HomePageHero;
