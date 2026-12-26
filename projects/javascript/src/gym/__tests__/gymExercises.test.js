import {
  GYM_CATEGORIES,
  GYM_EXERCISES,
  MAX_BOXES_PER_WEEK,
  groupExercisesByCategory,
} from '../gymExercises';

// Guards the hand-edited exercise list so a typo fails CI instead of breaking /gym.
describe('GYM_EXERCISES config', () => {
  test('slugs are unique and match what the API accepts', () => {
    const slugs = GYM_EXERCISES.map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => expect(slug).toMatch(/^[a-z0-9-]{1,48}$/));
  });

  test('section goals are whole numbers a section can actually reach', () => {
    GYM_CATEGORIES.forEach((c) => {
      const size = GYM_EXERCISES.filter((e) => e.category === c.id).length;
      expect(Number.isInteger(c.weeklyGoal)).toBe(true);
      expect(c.weeklyGoal).toBeGreaterThanOrEqual(0);
      expect(c.weeklyGoal).toBeLessThanOrEqual(size * MAX_BOXES_PER_WEEK);
    });
  });

  test('every exercise uses a known category', () => {
    const ids = new Set(GYM_CATEGORIES.map((c) => c.id));
    GYM_EXERCISES.forEach((e) => expect(ids.has(e.category)).toBe(true));
  });

  test('stretch is a plain checkbox with no time entry', () => {
    const stretch = GYM_EXERCISES.find((e) => e.slug === 'stretch');
    expect(stretch).toBeTruthy();
    expect(stretch.track).toBeUndefined();
  });

  test('tracked exercises declare kind, unit, and a positive step', () => {
    GYM_EXERCISES.filter((e) => e.track).forEach(({ track }) => {
      expect(['weight', 'time']).toContain(track.kind);
      expect(track.unit.length).toBeGreaterThan(0);
      expect(track.unit.length).toBeLessThanOrEqual(8);
      expect(track.step).toBeGreaterThan(0);
    });
  });
});

test('groupExercisesByCategory keeps category order and buckets unknowns in Other', () => {
  const groups = groupExercisesByCategory(
    [
      { slug: 'b', category: 'recovery' },
      { slug: 'a', category: 'cardio' },
      { slug: 'c', category: 'mystery' },
    ],
    GYM_CATEGORIES
  );
  expect(groups.map((g) => g.id)).toEqual(['cardio', 'recovery', 'other']);
});
