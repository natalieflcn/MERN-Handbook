// The small green dot used in the section labels, with a soft pulsing glow.
function GlowDot() {
  return (
    <span
      aria-hidden="true"
      className="size-2 flex-none rounded-full bg-green-100 motion-safe:animate-glow"
    />
  );
}

export default GlowDot;
