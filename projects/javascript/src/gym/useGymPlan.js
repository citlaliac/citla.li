import { useCallback, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'gym_plan_v1';

/** Planned slugs saved for this week. Anything from an earlier week is ignored. */
function readPlan(weekStart) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    const isCurrent = saved?.weekStart === weekStart && Array.isArray(saved.slugs);
    return { weekStart, slugs: isCurrent ? saved.slugs : [] };
  } catch {
    return { weekStart, slugs: [] };
  }
}

/** Storage can be blocked or full (private browsing); the plan then lasts until reload. */
function writePlan(plan) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Nothing to do: the on-screen plan still works.
  }
}

/**
 * Exercises picked for the current session. Kept on this device only, so the
 * highlights survive the phone reloading the page between sets, and cleared
 * when the week resets.
 *
 * @param {string} weekStart Monday as YYYY-MM-DD.
 * @returns {{ planned: Set<string>, setPlanned: (slug: string, on: boolean) => void }}
 */
export function useGymPlan(weekStart) {
  const [plan, setPlan] = useState(() => readPlan(weekStart));

  // Start fresh when the page is left open across the weekly reset.
  useEffect(() => {
    setPlan((prev) => (prev.weekStart === weekStart ? prev : readPlan(weekStart)));
  }, [weekStart]);

  useEffect(() => writePlan(plan), [plan]);

  const setPlanned = useCallback((slug, on) => {
    setPlan((prev) => {
      if (prev.slugs.includes(slug) === on) return prev;
      const slugs = on ? [...prev.slugs, slug] : prev.slugs.filter((s) => s !== slug);
      return { ...prev, slugs };
    });
  }, []);

  const planned = useMemo(() => new Set(plan.slugs), [plan.slugs]);

  return { planned, setPlanned };
}
