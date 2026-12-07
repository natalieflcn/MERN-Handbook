import type { ReactNode } from "react";

interface EyebrowProps {
  children: ReactNode;
  // Spacing below the pill differs per section, so the parent passes it.
  className?: string;
}

// The small green label above a section heading, with a softly pulsing dot.
function Eyebrow({ children, className = "" }: EyebrowProps) {
  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full border border-green-edge bg-green-tint px-3 py-1.5 font-mono text-[13px] text-green-0 ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-2 flex-none rounded-full bg-green-100 motion-safe:animate-glow"
      />
      {children}
    </p>
  );
}

export default Eyebrow;
