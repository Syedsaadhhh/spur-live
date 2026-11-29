import { useCallback, useEffect, useRef, useState } from 'react';

export function usePitchTimer(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  const accumulated = useRef(0);
  const startedAt = useRef<number | null>(null);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  const getSeconds = useCallback(() => Math.floor((accumulated.current + (startedAt.current === null ? 0 : performance.now() - startedAt.current)) / 1000), []);
  const stop = useCallback(() => {
    if (startedAt.current !== null) accumulated.current += performance.now() - startedAt.current;
    startedAt.current = null;
    if (interval.current !== null) clearInterval(interval.current);
    interval.current = null;
    setSeconds(getSeconds());
  }, [getSeconds]);
  const reset = useCallback(() => { stop(); accumulated.current = 0; setSeconds(0); }, [stop]);
  useEffect(() => {
    if (active) { startedAt.current = performance.now(); interval.current = setInterval(() => setSeconds(getSeconds()), 200); }
    else stop();
    return stop;
  }, [active, getSeconds, stop]);
  return { seconds, getSeconds, reset, stop };
}
