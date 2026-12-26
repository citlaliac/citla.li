/**
 * The exercise list for /gym. Edit this file and push to change what shows up.
 *
 * Each category (section):
 *   id          Stable id referenced by exercises below.
 *   label       Section heading.
 *   weeklyGoal  Total ticks across the whole section to aim for each week, in any
 *               mix of its exercises. The header turns into a green check when
 *               reached. 0 means no goal (no counter, no check).
 *
 * Each exercise:
 *   slug        Stable id stored with every log. Never rename a slug once it has
 *               history, or old logs will stop matching (renaming `name` is fine).
 *               Lowercase letters, numbers, and dashes only.
 *   name        Label shown on the page.
 *   category    One of the GYM_CATEGORIES ids.
 *   track       Optional. When set, ticking a box opens a big input for the
 *               weight or time you did. Omit it for a plain one-tap checkbox.
 *                 kind: 'weight' | 'time'
 *                 unit: label shown next to the number (e.g. 'lb', 'min', 'sec')
 *                 step: how much the − / + buttons change the number
 */

/** Boxes per exercise row: one per day of the week. */
export const MAX_BOXES_PER_WEEK = 7;

const POUNDS = { kind: 'weight', unit: 'lb', step: 5 };
const MINUTES = { kind: 'time', unit: 'min', step: 5 };
const SECONDS = { kind: 'time', unit: 'sec', step: 5 };

/** Sections on the main page, in display order. */
export const GYM_CATEGORIES = [
  { id: 'cardio', label: 'Warm-up & cardio', weeklyGoal: 3 },
  { id: 'lower', label: 'Legs & glutes', weeklyGoal: 6 },
  { id: 'upper', label: 'Upper body & core', weeklyGoal: 4 },
  { id: 'hang', label: 'Hangs & shoulders', weeklyGoal: 3 },
  { id: 'classes', label: 'Classes', weeklyGoal: 0 },
  { id: 'recovery', label: 'Recovery', weeklyGoal: 3 },
];

export const GYM_EXERCISES = [
  // Warm-up & cardio
  { slug: 'walk-warm-up', name: 'Walk warm-up', category: 'cardio', track: MINUTES },
  { slug: 'bike', name: 'Bike', category: 'cardio', track: MINUTES },
  { slug: 'arm-bike', name: 'Arm bike', category: 'cardio', track: MINUTES },
  // Stretch is a plain tick: no minutes to enter.
  { slug: 'stretch', name: 'Stretch', category: 'cardio' },

  // Legs & glutes
  { slug: 'leg-extension', name: 'Leg extension', category: 'lower', track: POUNDS },
  { slug: 'leg-press', name: 'Leg press', category: 'lower', track: POUNDS },
  { slug: 'hip-abduction', name: 'Hip abduction', category: 'lower', track: POUNDS },
  { slug: 'hip-adduction', name: 'Hip adduction', category: 'lower', track: POUNDS },
  { slug: 'hip-thrust', name: 'Hip thrusts', category: 'lower', track: POUNDS },
  { slug: 'heel-raise', name: 'Heel raises', category: 'lower' },
  { slug: 'squat', name: 'Squats', category: 'lower', track: POUNDS },
  { slug: 'deadlift', name: 'Deadlifts', category: 'lower', track: POUNDS },

  // Upper body & core
  { slug: 'shoulder-press', name: 'Shoulder press', category: 'upper', track: POUNDS },
  { slug: 'row-pull', name: 'Row pulls', category: 'upper', track: POUNDS },
  { slug: 'ab-crunch-machine', name: 'Ab crunch machine', category: 'upper', track: POUNDS },
  { slug: 'scapular-punch', name: 'Scapular punch stabilizers', category: 'upper', track: POUNDS },

  // Hangs & shoulders
  { slug: 'dead-hang', name: 'Dead hangs', category: 'hang', track: SECONDS },
  { slug: 'hanging-l-sit', name: 'Hanging L-sit', category: 'hang', track: SECONDS },
  { slug: 'scapular-pull-up', name: 'Scapular pull-ups', category: 'hang' },

  // Classes
  { slug: 'yoga', name: 'Yoga', category: 'classes' },
  { slug: 'flying-trapeze', name: 'Flying trapeze', category: 'classes' },

  // Recovery
  { slug: 'theragun', name: 'Theragun', category: 'recovery' },
  { slug: 'boots', name: 'Boots', category: 'recovery' },
  { slug: 'shake-plate', name: 'Shake plate', category: 'recovery' },
  { slug: 'sauna-steam', name: 'Sauna / steam', category: 'recovery' },
];

/**
 * Exercises grouped by category in display order. Categories with no exercises
 * are dropped, and any exercise with an unknown category lands in "Other".
 * @returns {{ id: string, label: string, weeklyGoal: number, exercises: object[] }[]}
 */
export function groupExercisesByCategory(exercises = GYM_EXERCISES, categories = GYM_CATEGORIES) {
  const known = new Set(categories.map((c) => c.id));
  const groups = categories.map((c) => ({
    ...c,
    exercises: exercises.filter((e) => e.category === c.id),
  }));
  const other = exercises.filter((e) => !known.has(e.category));
  if (other.length) groups.push({ id: 'other', label: 'Other', weeklyGoal: 0, exercises: other });
  return groups.filter((g) => g.exercises.length > 0);
}
