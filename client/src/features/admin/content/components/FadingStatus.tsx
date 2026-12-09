import { useEffect, useState } from "react";
import { FormStatus } from "../../../auth/components/FormMessages";
import { NOTICE_MS } from "../useNotice";

// A FormStatus whose message fades out and is gone after NOTICE_MS, like
// the notices under the page titles. For a message the page doesn't keep
// in its own state, such as New Card's "Card added." (shown while the
// form's last submit succeeded). fadeKey names this occurrence, e.g. the
// new card's id: a new key shows the message again and restarts the time.
function FadingStatus({
  message,
  fadeKey,
}: {
  message: string | null;
  fadeKey: string | number;
}) {
  // The key whose time is up. Its message stays hidden until a new key.
  const [expiredKey, setExpiredKey] = useState<string | number | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setExpiredKey(fadeKey), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [message, fadeKey]);

  const shown = message && expiredKey !== fadeKey ? message : null;
  return <FormStatus message={shown} fadeKey={fadeKey} />;
}

export default FadingStatus;
