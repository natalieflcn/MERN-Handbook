import { useNavigation } from "react-router";

// A thin green bar across the top of the screen while the next page loads.
// The current page stays until it's ready. Like Spinner, the bar only shows
// after 400ms, so quick loads don't flash.
function NavigationProgress() {
  const { state } = useNavigation();
  if (state === "idle") return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 h-1 animate-fade-in-late"
    >
      <div
        aria-hidden="true"
        className="size-full bg-green-100 motion-safe:animate-pulse"
      />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export default NavigationProgress;
