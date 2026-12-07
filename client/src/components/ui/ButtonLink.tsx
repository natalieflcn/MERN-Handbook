import { Link, type LinkProps } from "react-router";
import { buttonClass, type ButtonVariant } from "./buttonStyles";

interface ButtonLinkProps extends LinkProps {
  variant?: Exclude<ButtonVariant, "reveal">;
}

// A client-side link styled as a button. Use it for navigation; use a real
// <button> with buttonClass() for actions that don't change the URL.
function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ButtonLinkProps) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

export default ButtonLink;
