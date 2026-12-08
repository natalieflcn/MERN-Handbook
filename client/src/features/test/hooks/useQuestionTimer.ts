import { useEffect, useEffectEvent, useState } from "react";

// How often the countdown on screen refreshes. The time-out itself doesn't
// depend on this: it has its own setTimeout for the exact moment.
const TICK_MS = 250;

// Counts down one question's time and calls `onExpire` once when it runs
// out. Returns the milliseconds left, for display.
//
// It's built on a deadline (start time + duration), not on counting ticks:
// timers in a background tab can fire late or get bunched up, so counting
// "30 ticks" drifts, but the time left is always deadline − now.
//
// Meant to be used once per question: the component holding it is keyed by
// the question, so a new question remounts it with a fresh deadline. When
// `running` turns false (the answer was revealed) the countdown stops for
// good; it isn't designed to resume.
export function useQuestionTimer(
  durationMs: number,
  running: boolean,
  onExpire: () => void,
): number {
  // Read the clock only in initializers and effects, never while rendering.
  const [deadline] = useState(() => Date.now() + durationMs);
  const [now, setNow] = useState(() => Date.now());

  // useEffectEvent: the effect below can call the latest onExpire without
  // listing it as a dependency. Otherwise a new onExpire on every render
  // would restart the effect, and with it the timeout.
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!running) return;

    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    const timeout = setTimeout(
      () => {
        setNow(Date.now());
        expire();
      },
      Math.max(0, deadline - Date.now()),
    );

    // Pausing, a new question (unmount) or leaving the page clears both, so
    // no timer is left running to fire later.
    return () => {
      clearInterval(tick);
      clearTimeout(timeout);
    };
  }, [running, deadline]);

  return Math.max(0, deadline - now);
}
