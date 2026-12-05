import { Link, type LinkProps } from "react-router";

type Variant = "primary" | "secondary";

interface ButtonLinkProps extends LinkProps {
  variant?: Variant;
}

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] px-6 text-base font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

const variants: Record<Variant, string> = {
  primary: "bg-green-100 text-dark-200 hover:bg-green-0",
  secondary:
    "border border-line-300 text-light-100 hover:border-muted-200 hover:bg-surface-200",
};

// A client-side link styled as a button. Use it for navigation; use a real
// <button> for actions that don't change the URL.
function ButtonLink({ variant = "primary", className = "", ...props }: ButtonLinkProps) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export default ButtonLink;
