import ButtonLink from "../../../../components/ui/ButtonLink";

function HomePageCTA() {
  return (
    <section aria-labelledby="cta-heading">
      <div className="page-container py-28">
        <div className="rounded-3xl border border-green-edge bg-green-tint px-8 py-16 text-center">
          <h2
            id="cta-heading"
            className="mx-auto max-w-[640px] font-display text-[clamp(2rem,4vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.025em] text-light-0"
          >
            Get ready for your SWE interview today.
          </h2>
          <p className="mx-auto mt-4 max-w-[520px] text-light-200">
            Create a free account to take timed tests, save your results and see exactly where
            to focus next.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/signup">Sign up free</ButtonLink>
            <ButtonLink to="/login" variant="secondary">
              I already have an account
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HomePageCTA;
