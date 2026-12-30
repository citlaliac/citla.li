import {
  GYM_CATEGORIES,
  GYM_EXERCISES,
  MAX_BOXES_PER_WEEK,
  groupExercisesByCategory,
  mergeExercises,
  slugFromName,
  uniqueExerciseSlug,
  validateNewExercise,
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

test('slugFromName makes an API-safe id and uniqueExerciseSlug avoids collisions', () => {
  expect(slugFromName('  Lat pulldown ')).toBe('lat-pulldown');
  expect(slugFromName('!!!')).toBe('exercise');
  expect(uniqueExerciseSlug('stretch', ['stretch', 'stretch-2'])).toBe('stretch-3');
});

test('mergeExercises appends saved exercises and skips a built-in slug', () => {
  const merged = mergeExercises([
    { slug: 'stretch', name: 'Nope', category: 'cardio' },
    { slug: 'lat-pulldown', name: 'Lat pulldown', category: 'upper' },
  ]);
  expect(merged.find((exercise) => exercise.slug === 'stretch').name).toBe('Stretch');
  expect(merged[merged.length - 1].slug).toBe('lat-pulldown');
});

test('mergeExercises moves saved exercises out of a retired category', () => {
  const merged = mergeExercises([
    { slug: 'shoulder-open-books', name: 'Shoulder open books', category: 'hang' },
  ]);
  expect(merged[merged.length - 1].category).toBe('upper');
  expect(groupExercisesByCategory(merged).some((group) => group.id === 'other')).toBe(false);
});

test('mergeExercises applies per-exercise category moves', () => {
  const merged = mergeExercises([
    { slug: slugFromName('Lat pull down'), name: 'Lat pull down', category: 'upper' },
    { slug: slugFromName('Bicep curl'), name: 'Bicep curl', category: 'upper' },
  ]);
  const categoryOf = (name) => merged.find((exercise) => exercise.name === name).category;
  expect(categoryOf('Lat pull down')).toBe('core');
  expect(categoryOf('Bicep curl')).toBe('upper');
});

test('validateNewExercise rejects a blank or duplicate name', () => {
  expect(validateNewExercise({ name: '  ', category: 'upper', track: 'weight' }).error).toBe(
    'Enter a name'
  );
  expect(
    validateNewExercise({ name: 'heel raises', category: 'lower', track: 'weight' }, GYM_EXERCISES).error
  ).toBe('That exercise is already on the list');
  expect(validateNewExercise({ name: 'Lunges', category: 'lower', track: 'none' })).toEqual({
    name: 'Lunges',
    category: 'lower',
    track: 'none',
    unit: null,
  });
});

test('validateNewExercise asks for minutes or seconds when time is selected', () => {
  expect(validateNewExercise({ name: 'Side plank', category: 'upper', track: 'time' }).error).toBe(
    'Pick minutes or seconds'
  );
  expect(
    validateNewExercise({ name: 'Side plank', category: 'upper', track: 'time', unit: 'sec' })
  ).toEqual({
    name: 'Side plank',
    category: 'upper',
    track: 'time',
    unit: 'sec',
  });
});
