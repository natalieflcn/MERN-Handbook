// A green loading ring, centered in the space it's given. It stays invisible
// for the first 400ms (animate-fade-in-late), so quick loads finish without
// a flash of spinner; only slow ones show it.
//
// The ring spins only when motion is allowed. With reduced motion it stays
// still, and the visible "Loading" text says what's happening.
// py-24 by default, so it sits well below whatever is above it; it's used
// directly as a route's HydrateFallback, which passes no props.
function Spinner({ className = "py-24" }: { className?: string }) {
  return (
    <div
      role="status"
      className={`flex animate-fade-in-late flex-col items-center gap-3 ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-9 rounded-full border-3 border-line-300 border-t-green-100 motion-safe:animate-spin"
      />
      <span className="font-mono text-[13px] text-muted-200">Loading…</span>
    </div>
  );
}

export default Spinner;
