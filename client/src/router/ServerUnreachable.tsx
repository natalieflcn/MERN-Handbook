import { useState } from "react";
import { buttonClass } from "../components/ui/buttonStyles";
import ErrorPage from "../components/ui/ErrorPage";
import { useAuth } from "../features/auth/useAuth";
import { useHomeLink } from "./useHomeLink";

// Shown by RequireRole, inside the page layout, when the server couldn't be
// reached to ask who is logged in. Sending the user to /login would be
// wrong: they may well be logged in. Try again asks the server once more;
// if it answers, the guard lets them in or sends them to /login as usual.
function ServerUnreachable() {
  const { checkAgain } = useAuth();
  const homeLink = useHomeLink();
  const [trying, setTrying] = useState(false);

  async function tryAgain() {
    if (trying) return;
    setTrying(true);
    await checkAgain();
    // Still here only if the server is still unreachable.
    setTrying(false);
  }

  return (
    <ErrorPage
      title="Couldn't Load"
      message="Couldn't reach the server. Check your connection and try again."
      back={homeLink}
    >
      <button
        type="button"
        onClick={() => void tryAgain()}
        aria-disabled={trying || undefined}
        className={buttonClass("primary", "self-start")}
      >
        {trying ? "Trying again…" : "Try again"}
      </button>
    </ErrorPage>
  );
}

export default ServerUnreachable;
