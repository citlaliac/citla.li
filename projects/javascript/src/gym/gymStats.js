/**
 * Pure helpers that turn raw gym logs into per-exercise and per-section numbers for the UI.
 */

import { elapsedDaysInRange } from './gymDates';

/** Times-per-week for a count over a range. A week view always counts as one week. */
function perWeekFor(count, range, today) {
  if (range.kind === 'week') return count;
  return count / Math.max(elapsedDaysInRange(range, today) / 7, 1);
}

/** Logs for one exercise, keyed by slug, each list in the order they were done. */
export function groupLogsBySlug(logs) {
  const bySlug = {};
  for (const log of logs) {
    if (!bySlug[log.exerciseSlug]) bySlug[log.exerciseSlug] = [];
    bySlug[log.exerciseSlug].push(log);
  }
  return bySlug;
}

/**
 * Per-exercise summary for a stats range. Logs must be in the order they were done
 * (the API returns them by date, then id), so `values` reads oldest to newest.
 * @returns {{ exercise: object, count: number, perWeek: number, values: number[],
 *             total: number|null, best: number|null, average: number|null,
 *             first: number|null, latest: number|null, change: number|null }}
 */
export function summarizeExercise(exercise, logs, range, today = new Date()) {
  const count = logs.length;
  const values = logs.map((l) => l.value).filter((v) => typeof v === 'number');
  const has = values.length > 0;
  const total = has ? values.reduce((sum, v) => sum + v, 0) : null;
  const first = has ? values[0] : null;
  const latest = has ? values[values.length - 1] : null;
  return {
    exercise,
    count,
    perWeek: perWeekFor(count, range, today),
    values,
    total,
    best: has ? Math.max(...values) : null,
    average: has ? total / values.length : null,
    first,
    latest,
    // Only meaningful with two or more entries in the range.
    change: values.length > 1 ? latest - first : null,
  };
}

/** Every exercise's summary, keyed by slug. Exercises with no logs still appear with zeros. */
export function summarizeLogs(exercises, logs, range, today = new Date()) {
  const bySlug = groupLogsBySlug(logs);
  const summaries = {};
  for (const exercise of exercises) {
    summaries[exercise.slug] = summarizeExercise(exercise, bySlug[exercise.slug] || [], range, today);
  }
  return summaries;
}

/**
 * A section's weekly progress: total ticks across its exercises vs its goal.
 * Sections with a goal of 0 have no goal and never "complete".
 * @returns {{ done: number, goal: number, hasGoal: boolean, complete: boolean }}
 */
export function sectionProgress(group, logsBySlug) {
  const done = group.exercises.reduce((sum, e) => sum + (logsBySlug[e.slug]?.length || 0), 0);
  const goal = group.weeklyGoal || 0;
  const hasGoal = goal > 0;
  return { done, goal, hasGoal, complete: hasGoal && done >= goal };
}

/** Sections at goal this week, out of the sections that have a goal. */
export function countSectionsComplete(groups, logsBySlug) {
  const progress = groups.map((g) => sectionProgress(g, logsBySlug)).filter((p) => p.hasGoal);
  return { complete: progress.filter((p) => p.complete).length, total: progress.length };
}

/**
 * A section's totals for a stats range, built from its exercises' summaries.
 * `goalPct` is average ticks per week against the weekly goal (0 when no goal).
 * @returns {{ count: number, perWeek: number, goal: number, goalPct: number }}
 */
export function summarizeSection(group, summaries, range, today = new Date()) {
  const count = group.exercises.reduce((sum, e) => sum + (summaries[e.slug]?.count || 0), 0);
  const perWeek = perWeekFor(count, range, today);
  const goal = group.weeklyGoal || 0;
  return { count, perWeek, goal, goalPct: goal > 0 ? Math.min(perWeek / goal, 1) : 0 };
}

/** "135 lb", "45 min", "1h 30m", "1m 30s". Drops trailing ".0". */
export function formatValue(value, unit) {
  if (value == null) return '';
  if (unit === 'sec' && value >= 60) {
    const minutes = Math.floor(value / 60);
    const seconds = Math.round(value % 60);
    return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  if (unit === 'min' && value >= 60) {
    const hours = Math.floor(value / 60);
    const minutes = Math.round(value % 60);
    return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const rounded = Math.round(value * 10) / 10;
  return unit ? `${rounded} ${unit}` : String(rounded);
}

/** "+15 lb", "−5 min", "No change". */
export function formatChange(change, unit) {
  if (change == null) return '';
  if (Math.abs(change) < 0.05) return 'No change';
  const sign = change > 0 ? '+' : '−';
  return `${sign}${formatValue(Math.abs(change), unit)}`;
}

/** Compact number for inside a checkbox: 135, 1.2k. */
export function formatBoxValue(value) {
  if (value == null) return '';
  if (value >= 1000) return `${Math.round(value / 100) / 10}k`;
  return String(Math.round(value * 10) / 10);
}
