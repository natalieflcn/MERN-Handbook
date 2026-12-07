import ButtonLink from "../../../../components/ui/ButtonLink";

function HomePageCTA() {
  return (
    <section aria-labelledby="cta-heading">
      <div className="page-container py-28">
        <div className="relative overflow-hidden rounded-3xl border border-green-edge bg-green-tint px-8 py-16 text-center">
          {/* The shimmer: a soft diagonal band of light that sweeps left to
              right, clipped by the panel's overflow-hidden. It only exists
              when motion is allowed, so it never sits still on the panel. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/4 bg-linear-to-r from-transparent via-light-0/10 to-transparent motion-safe:block motion-safe:animate-shimmer"
          />
          {/* relative keeps the content painted above the shimmer. */}
          <div className="relative">
            <h2
              id="cta-heading"
              className="mx-auto max-w-[640px] font-display text-[clamp(2rem,4vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.025em] text-light-0"
            >
              Get ready for your SWE interview today.
            </h2>
            <p className="mx-auto mt-4 max-w-[530px] text-light-200">
              Create a free account to take timed tests, track your performance,
              and see exactly what to focus on next.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink to="/signup">Create an account now</ButtonLink>
              <ButtonLink to="/login" variant="secondary">
                Login
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HomePageCTA;
