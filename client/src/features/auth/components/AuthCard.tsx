import { useEffect, useRef, type ReactNode } from "react";

interface AuthCardProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  // Under a line at the bottom, e.g. "Don't have an account? Sign up".
  footer?: ReactNode;
  // Move focus to the title when the card appears. For a card that replaces
  // a form after it's sent ("Check your email"): the button that had focus
  // is gone, and this tells screen reader users what happened. Give that
  // card a `key`, so React mounts it fresh instead of reusing the form's.
  focusTitle?: boolean;
}

// The centered panel that login, signup and the password pages sit in.
function AuthCard({
  title,
  description,
  children,
  footer,
  focusTitle = false,
}: AuthCardProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusTitle) titleRef.current?.focus();
  }, [focusTitle]);

  return (
    <div className="page-container flex justify-center py-16">
      <div className="w-full max-w-[440px] rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-8">
        <h1
          ref={titleRef}
          tabIndex={focusTitle ? -1 : undefined}
          className="font-display text-[32px] leading-[1.15] font-semibold tracking-[-0.02em] text-light-0 focus:outline-none"
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-[15px] text-muted-100">{description}</p>
        )}

        <div className="mt-7">{children}</div>

        {footer && (
          <div className="mt-7 border-t border-line-200 pt-5 text-center text-[14px] text-muted-100">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthCard;
