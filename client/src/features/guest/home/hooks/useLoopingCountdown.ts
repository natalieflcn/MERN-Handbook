import { useEffect, useState } from "react";

// Counts down once a second from `duration` to 0, then starts again from
// `duration`, for as long as `running` is true. Once `running` turns false
// the count freezes where it is.
export function useLoopingCountdown(duration: number, running: boolean) {
  const [secondsLeft, setSecondsLeft] = useState(duration);

  useEffect(() => {
    if (!running) return;

    const id = setInterval(() => {
      setSecondsLeft((s) => (s <= 0 ? duration : s - 1));
    }, 1000);

    // Clearing the interval on cleanup stops the count when `running` changes
    // or the component unmounts, so no timer is left ticking in the background.
    return () => clearInterval(id);
  }, [duration, running]);

  return secondsLeft;
}
