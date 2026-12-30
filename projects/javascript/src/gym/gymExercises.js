/**
 * Built-in exercise list for /gym. Extra exercises added from stats are saved
 * separately and merged on top of this list. Edit this file and push to change
 * the built-in set.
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
  { id: 'warmup', label: 'Warm Up', weeklyGoal: 3 },
  { id: 'cardio', label: 'Cardio', weeklyGoal: 0 },
  { id: 'lower', label: 'Legs, Hips and Lower', weeklyGoal: 6 },
  { id: 'upper', label: 'Arms, Shoulders, and above', weeklyGoal: 6 },
  { id: 'core', label: 'Core and back', weeklyGoal: 3 },
  { id: 'classes', label: 'Classes', weeklyGoal: 0 },
  { id: 'recovery', label: 'Recovery', weeklyGoal: 3 },
];

export const GYM_EXERCISES = [
  // Warm Up
  { slug: 'walk-warm-up', name: 'Walk warm-up', category: 'warmup', track: MINUTES },
  { slug: 'bike', name: 'Bike', category: 'warmup', track: MINUTES },
  { slug: 'arm-bike', name: 'Arm bike', category: 'warmup', track: MINUTES },
  // Stretch is a plain tick: no minutes to enter.
  { slug: 'stretch', name: 'Stretch', category: 'warmup' },

  // Cardio
  { slug: 'long-walk', name: 'Long walk', category: 'cardio', track: MINUTES },
  { slug: 'run', name: 'Run', category: 'cardio', track: MINUTES },
  { slug: 'long-bike', name: 'Long bike', category: 'cardio', track: MINUTES },

  // Legs, Hips and Lower
  { slug: 'leg-extension', name: 'Leg extension', category: 'lower', track: POUNDS },
  { slug: 'leg-press', name: 'Leg press', category: 'lower', track: POUNDS },
  { slug: 'hip-abduction', name: 'Hip abduction', category: 'lower', track: POUNDS },
  { slug: 'hip-adduction', name: 'Hip adduction', category: 'lower', track: POUNDS },
  { slug: 'hip-thrust', name: 'Hip thrusts', category: 'lower', track: POUNDS },
  { slug: 'heel-raise', name: 'Heel raises', category: 'lower' },
  // These two were renamed; the slugs keep their old wording so past logs still match.
  { slug: 'dead-hang', name: 'Full Hanging L-sit', category: 'lower', track: SECONDS },
  { slug: 'hanging-l-sit', name: 'Forearm Sits', category: 'lower', track: SECONDS },

  // Arms, Shoulders, and above
  { slug: 'shoulder-press', name: 'Shoulder press', category: 'upper', track: POUNDS },
  { slug: 'row-pull', name: 'Row pulls', category: 'upper', track: POUNDS },
  { slug: 'scapular-punch', name: 'Scapular punch stabilizers', category: 'upper', track: POUNDS },
  { slug: 'scapular-pull-up', name: 'Scapular pull-ups', category: 'upper' },

  // Core and back
  { slug: 'ab-crunch-machine', name: 'Ab crunch machine', category: 'core', track: POUNDS },
  { slug: 'plank', name: 'Plank', category: 'core', track: SECONDS },
  { slug: 'hollow-hold', name: 'Hollow hold', category: 'core', track: SECONDS },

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

/** Tracking choices the add-exercise form can save. */
export const GYM_TRACK_KINDS = ['none', 'weight', 'time'];

/** Time units a new exercise can use. */
export const GYM_TIME_UNITS = ['min', 'sec'];

/**
 * Weight/time settings for a new exercise.
 * Weight is always pounds. Time is minutes or seconds, chosen on the form.
 * @param {'none'|'weight'|'time'} kind
 * @param {'min'|'sec'} [unit]
 * @returns {{ kind: string, unit: string, step: number }|null}
 */
export function trackForKind(kind, unit) {
  if (kind === 'weight') return POUNDS;
  if (kind === 'time' && unit === 'sec') return SECONDS;
  if (kind === 'time' && unit === 'min') return MINUTES;
  return null;
}

/** Trim and collapse spaces so "  Lat   pulldown " and "Lat pulldown" match. */
export function normalizeExerciseName(name) {
  return String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Stable slug from a display name. Accents are stripped so the API slug rule
 * (lowercase letters, numbers, dashes, max 48) still holds.
 */
export function slugFromName(name) {
  const slug = normalizeExerciseName(name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'exercise';
}

/**
 * Pick a slug that is not already used by a built-in or saved exercise.
 * @param {string} base
 * @param {Iterable<string>} taken
 */
export function uniqueExerciseSlug(base, taken) {
  const used = taken instanceof Set ? taken : new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (n < 1000) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, 48 - suffix.length)}${suffix}`;
    if (!used.has(candidate)) return candidate;
    n += 1;
  }
  return `${base.slice(0, 39)}-${Date.now().toString(36)}`.slice(0, 48);
}

/**
 * Where saved exercises go when their category no longer exists.
 * Saved rows keep the old id, so this keeps them out of "Other".
 */
const RETIRED_CATEGORIES = { hang: 'upper' };

/** Saved exercises moved to a different category since they were added, by slug. */
const MOVED_EXERCISES = { 'lat-pull-down': 'core' };

/**
 * Built-in exercises plus saved ones. A saved slug that already exists is
 * dropped so old logs stay attached to the original exercise. Saved exercises
 * that were moved, or sit in a retired category, get their new category.
 */
export function mergeExercises(custom = [], builtIn = GYM_EXERCISES) {
  const seen = new Set(builtIn.map((exercise) => exercise.slug));
  const extras = [];
  for (const exercise of custom) {
    if (!exercise?.slug || seen.has(exercise.slug)) continue;
    seen.add(exercise.slug);
    const category =
      MOVED_EXERCISES[exercise.slug] ??
      RETIRED_CATEGORIES[exercise.category] ??
      exercise.category;
    extras.push({ ...exercise, category });
  }
  return [...builtIn, ...extras];
}

/**
 * Validate an add-exercise payload against the current list.
 * @returns {{ name: string, category: string, track: 'none'|'weight'|'time', unit: string|null, error?: string }}
 */
export function validateNewExercise({ name, category, track, unit }, existing = GYM_EXERCISES) {
  const cleanName = normalizeExerciseName(name);
  if (!cleanName) return { error: 'Enter a name' };
  if (cleanName.length > 80) return { error: 'Name is too long' };
  if (!GYM_CATEGORIES.some((item) => item.id === category)) {
    return { error: 'Pick a category' };
  }
  if (!GYM_TRACK_KINDS.includes(track)) return { error: 'Pick weight, time, or none' };
  if (track === 'time' && !GYM_TIME_UNITS.includes(unit)) {
    return { error: 'Pick minutes or seconds' };
  }
  const takenName = existing.some(
    (exercise) => exercise.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (takenName) return { error: 'That exercise is already on the list' };
  return {
    name: cleanName,
    category,
    track,
    unit: track === 'time' ? unit : track === 'weight' ? 'lb' : null,
  };
}
