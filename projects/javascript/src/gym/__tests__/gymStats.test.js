import { getRange } from '../gymDates';
import {
  countSectionsComplete,
  formatBoxValue,
  formatChange,
  formatValue,
  groupLogsBySlug,
  sectionProgress,
  summarizeExercise,
  summarizeLogs,
  summarizeSection,
} from '../gymStats';

const squat = { slug: 'squat', track: { kind: 'weight', unit: 'lb' } };
const walk = { slug: 'walk' };

const log = (id, exerciseSlug, performedOn, value = null) => ({ id, exerciseSlug, performedOn, value });

describe('summarizeExercise', () => {
  test('week view reports the raw count and weight stats', () => {
    const range = getRange('week', new Date(2026, 11, 22));
    const s = summarizeExercise(
      squat,
      [log(1, 'squat', '2026-12-21', 100), log(2, 'squat', '2026-12-23', 120)],
      range,
      new Date(2026, 11, 23)
    );
    expect(s.count).toBe(2);
    expect(s.perWeek).toBe(2);
    expect(s.best).toBe(120);
    expect(s.average).toBe(110);
    expect(s.total).toBe(220);
    expect(s.first).toBe(100);
    expect(s.latest).toBe(120);
    expect(s.change).toBe(20);
    expect(s.values).toEqual([100, 120]);
  });

  test('change needs at least two entries', () => {
    const range = getRange('week', new Date(2026, 11, 22));
    const s = summarizeExercise(squat, [log(1, 'squat', '2026-12-21', 100)], range);
    expect(s.latest).toBe(100);
    expect(s.change).toBeNull();
  });

  test('month view averages over elapsed weeks', () => {
    const range = getRange('month', new Date(2026, 10, 1)); // November: 30 days
    const logs = Array.from({ length: 6 }, (_, i) => log(i, 'walk', '2026-11-0' + (i + 1)));
    const s = summarizeExercise(walk, logs, range, new Date(2026, 11, 26));
    expect(s.perWeek).toBeCloseTo(6 / (30 / 7));
    expect(s.best).toBeNull();
  });
});

describe('section goals', () => {
  const legs = { id: 'legs', weeklyGoal: 3, exercises: [squat, walk] };
  const classes = { id: 'classes', weeklyGoal: 0, exercises: [{ slug: 'yoga' }] };

  test('counts total ticks across the section, in any mix', () => {
    const bySlug = groupLogsBySlug([
      log(1, 'squat', '2026-12-21'),
      log(2, 'squat', '2026-12-22'),
      log(3, 'walk', '2026-12-22'),
    ]);
    expect(sectionProgress(legs, bySlug)).toEqual({ done: 3, goal: 3, hasGoal: true, complete: true });
  });

  test('a goal of 0 means no goal and never complete', () => {
    const bySlug = groupLogsBySlug([log(1, 'yoga', '2026-12-21')]);
    expect(sectionProgress(classes, bySlug)).toEqual({ done: 1, goal: 0, hasGoal: false, complete: false });
  });

  test('countSectionsComplete ignores sections without a goal', () => {
    const bySlug = groupLogsBySlug([log(1, 'squat', '2026-12-21'), log(2, 'yoga', '2026-12-21')]);
    expect(countSectionsComplete([legs, classes], bySlug)).toEqual({ complete: 0, total: 1 });
  });

  test('summarizeSection averages section ticks per week against the goal', () => {
    const range = getRange('week', new Date(2026, 11, 22));
    const summaries = summarizeLogs(
      legs.exercises,
      [log(1, 'squat', '2026-12-21'), log(2, 'walk', '2026-12-22')],
      range
    );
    const s = summarizeSection(legs, summaries, range);
    expect(s.count).toBe(2);
    expect(s.goalPct).toBeCloseTo(2 / 3);
  });
});

describe('formatting', () => {
  test('seconds become minutes past 60', () => {
    expect(formatValue(45, 'sec')).toBe('45 sec');
    expect(formatValue(90, 'sec')).toBe('1m 30s');
  });

  test('minutes become hours past 60', () => {
    expect(formatValue(45, 'min')).toBe('45 min');
    expect(formatValue(90, 'min')).toBe('1h 30m');
    expect(formatValue(120, 'min')).toBe('2h');
  });

  test('weights drop trailing zeros', () => {
    expect(formatValue(135, 'lb')).toBe('135 lb');
    expect(formatValue(22.5, 'lb')).toBe('22.5 lb');
  });

  test('changes are signed', () => {
    expect(formatChange(15, 'lb')).toBe('+15 lb');
    expect(formatChange(-5, 'min')).toBe('−5 min');
    expect(formatChange(0, 'lb')).toBe('No change');
  });

  test('box values stay short', () => {
    expect(formatBoxValue(135)).toBe('135');
    expect(formatBoxValue(1250)).toBe('1.3k');
  });
});
