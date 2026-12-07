import type { ReactNode } from "react";
import Eyebrow from "./Eyebrow";

interface FeatureIntroProps {
  eyebrow: string;
  title: string;
  headingId: string;
  as?: "h2" | "h3";
  children: ReactNode;
}

// The text column of a feature section: a small label, the heading, then
// whatever copy, list or link the section passes as children.
function FeatureIntro({
  eyebrow,
  title,
  headingId,
  as: Heading = "h3",
  children,
}: FeatureIntroProps) {
  return (
    <>
      <Eyebrow className="mb-3">{eyebrow.toUpperCase()}</Eyebrow>
      <Heading
        id={headingId}
        className="mt-2.5 font-display text-[34px] leading-[1.15] font-semibold tracking-[-0.015em] text-light-0"
      >
        {title}
      </Heading>
      {children}
    </>
  );
}

export default FeatureIntro;
