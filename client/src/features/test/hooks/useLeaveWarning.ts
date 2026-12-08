import { useEffect } from "react";
import { useBlocker } from "react-router";

// While `when` is true, leaving the page asks first. Two kinds of leaving,
// two ways of asking:
// - Unloading the page (reload, closing the tab, typing a new address):
//   the browser's own "Leave site?" dialog. Browsers don't let pages change
//   its wording, so `message` isn't shown there.
// - Navigating inside the app (any <Link>, including the navbar, footer and
//   Logout, and the browser's Back and Forward buttons): React Router holds
//   the navigation, and window.confirm shows `message`. OK lets it through;
//   Cancel stays put.
export function useLeaveWarning(when: boolean, message: string) {
  useEffect(() => {
    if (!when) return;

    const warn = (event: BeforeUnloadEvent) => {
      // preventDefault is the standard way to ask; returnValue is for
      // older browsers that still need it.
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [when]);

  // A held navigation sets blocker.state to "blocked", which re-renders
  // this component; the effect then asks.
  const blocker = useBlocker(when);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(message)) blocker.proceed();
    else blocker.reset();
  }, [blocker, message]);
}
