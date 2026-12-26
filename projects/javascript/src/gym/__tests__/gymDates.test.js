import {
  addDays,
  elapsedDaysInRange,
  formatWeekLabel,
  getRange,
  parseIsoDate,
  shiftAnchor,
  startOfWeek,
  toIsoDate,
} from '../gymDates';

describe('startOfWeek', () => {
  test('Sunday belongs to the week that started the previous Monday', () => {
    // Sun Dec 27 2026 -> Mon Dec 21
    expect(toIsoDate(startOfWeek(new Date(2026, 11, 27, 23, 59)))).toBe('2026-12-21');
  });

  test('Monday just after midnight starts a fresh week', () => {
    expect(toIsoDate(startOfWeek(new Date(2026, 11, 28, 0, 1)))).toBe('2026-12-28');
  });

  test('crosses month and year boundaries', () => {
    // Fri Jan 1 2027 -> Mon Dec 28 2026
    expect(toIsoDate(startOfWeek(new Date(2027, 0, 1)))).toBe('2026-12-28');
  });
});

describe('getRange', () => {
  const anchor = new Date(2026, 1, 11); // Wed Feb 11 2026

  test('week is Monday through Sunday', () => {
    expect(getRange('week', anchor)).toEqual({
      kind: 'week',
      start: '2026-02-09',
      end: '2026-02-15',
      label: 'Feb 9 – 15',
    });
  });

  test('month covers the whole calendar month', () => {
    const range = getRange('month', anchor);
    expect([range.start, range.end, range.label]).toEqual(['2026-02-01', '2026-02-28', 'February 2026']);
  });

  test('year covers Jan 1 through Dec 31', () => {
    const range = getRange('year', anchor);
    expect([range.start, range.end, range.label]).toEqual(['2026-01-01', '2026-12-31', '2026']);
  });
});

describe('shiftAnchor', () => {
  test('month shift from the 31st does not skip a month', () => {
    const next = shiftAnchor('month', new Date(2026, 0, 31), 1);
    expect(getRange('month', next).start).toBe('2026-02-01');
  });

  test('week shift moves seven days', () => {
    expect(toIsoDate(shiftAnchor('week', new Date(2026, 11, 26), -1))).toBe('2026-12-19');
  });
});

test('formatWeekLabel spells out the end month when the week spans two months', () => {
  expect(formatWeekLabel(parseIsoDate('2026-12-28'))).toBe('Dec 28 – Jan 3');
});

test('addDays survives DST changes', () => {
  // US DST starts Sun Mar 8 2026
  expect(toIsoDate(addDays(parseIsoDate('2026-03-07'), 2))).toBe('2026-03-09');
});

describe('elapsedDaysInRange', () => {
  test('counts only days that have happened in the current range', () => {
    const range = getRange('month', new Date(2026, 11, 1));
    expect(elapsedDaysInRange(range, new Date(2026, 11, 10, 15))).toBe(10);
  });

  test('past ranges count every day', () => {
    const range = getRange('year', new Date(2025, 5, 1));
    expect(elapsedDaysInRange(range, new Date(2026, 11, 26))).toBe(365);
  });
});
