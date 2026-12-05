import FeatureIntro from "./FeatureIntro";
import IllustrationPlaceholder from "./IllustrationPlaceholder";

function HomePageDashboard() {
  return (
    <section aria-labelledby="dashboard-heading">
      <div className="page-container flex flex-wrap items-center gap-16 py-28">
        <div className="min-w-0 flex-[1_1_400px]">
          <FeatureIntro eyebrow="03 · Dashboard" title="Your report card, always up to date." headingId="dashboard-heading">
            <p className="mt-4 text-muted-100">
              Your dashboard turns test results into a clear picture: average scores by subject,
              your strongest and weakest concepts, and the sets worth reviewing next. Stop
              guessing what to study.
            </p>
          </FeatureIntro>
        </div>
        <IllustrationPlaceholder className="flex-[1_1_440px]" />
      </div>
    </section>
  );
}

export default HomePageDashboard;
