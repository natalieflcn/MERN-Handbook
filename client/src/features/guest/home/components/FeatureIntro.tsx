import type { ReactNode } from "react";
import { FiCheck } from "react-icons/fi";

interface FeatureIntroProps {
  eyebrow: string;
  title: string;
  headingId: string;
  as?: "h2" | "h3";
  children: ReactNode;
}

// The text column of a feature section: a small label, the heading, then
// whatever copy, list or link the section passes as children.
function FeatureIntro({ eyebrow, title, headingId, as: Heading = "h3", children }: FeatureIntroProps) {
  return (
    <>
      <p className="font-mono text-[13px] text-muted-200">{eyebrow}</p>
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

interface CheckListProps {
  items: string[];
}

export function CheckList({ items }: CheckListProps) {
  return (
    <ul className="mt-6 flex flex-col gap-2.5 text-light-200">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <FiCheck aria-hidden="true" className="mt-1 size-5 flex-none text-green-100" strokeWidth={2.5} />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default FeatureIntro;
