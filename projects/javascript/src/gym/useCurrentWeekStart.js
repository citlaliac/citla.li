import { useEffect, useState } from 'react';
import { startOfWeek, toIsoDate } from './gymDates';

const RECHECK_MS = 60 * 1000;

/**
 * Monday (YYYY-MM-DD) of the current week. Re-checks every minute and whenever
 * the tab/app comes back to the foreground, so a page left open over Sunday
 * night flips to the fresh week without a reload.
 */
export function useCurrentWeekStart() {
  const [weekStart, setWeekStart] = useState(() => toIsoDate(startOfWeek(new Date())));

  useEffect(() => {
    const recheck = () => setWeekStart(toIsoDate(startOfWeek(new Date())));
    const onVisible = () => {
      if (document.visibilityState === 'visible') recheck();
    };
    const timer = setInterval(recheck, RECHECK_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', recheck);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', recheck);
    };
  }, []);

  return weekStart;
}
