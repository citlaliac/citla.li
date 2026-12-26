/**
 * Local-time date helpers for the gym tracker.
 *
 * Weeks run Monday through Sunday, so the checklist "resets" at midnight
 * between Sunday and Monday in the browser's timezone. Dates travel to the
 * server as YYYY-MM-DD strings so nothing shifts across UTC.
 */

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const RANGE_KINDS = ['week', 'month', 'year'];

export function toIsoDate(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function parseIsoDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/** Monday 00:00 local of the week containing `date`. */
export function startOfWeek(date) {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

function formatShort(date) {
  return `${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** "Dec 21 – 27" or "Dec 28 – Jan 3" for a Monday-start week. */
export function formatWeekLabel(weekStart) {
  const end = addDays(weekStart, 6);
  const endLabel = end.getMonth() === weekStart.getMonth() ? String(end.getDate()) : formatShort(end);
  return `${formatShort(weekStart)} – ${endLabel}`;
}

/**
 * Inclusive date range for a stats view.
 * @param {'week'|'month'|'year'} kind
 * @param {Date} anchor Any date inside the wanted range.
 * @returns {{ kind: string, start: string, end: string, label: string }}
 */
export function getRange(kind, anchor) {
  if (kind === 'week') {
    const start = startOfWeek(anchor);
    return {
      kind,
      start: toIsoDate(start),
      end: toIsoDate(addDays(start, 6)),
      label: formatWeekLabel(start),
    };
  }
  if (kind === 'month') {
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    return {
      kind,
      start: toIsoDate(start),
      end: toIsoDate(end),
      label: `${MONTH_LONG[start.getMonth()]} ${start.getFullYear()}`,
    };
  }
  const year = anchor.getFullYear();
  return { kind: 'year', start: `${year}-01-01`, end: `${year}-12-31`, label: String(year) };
}

/** Move the anchor one week/month/year forward (+1) or back (-1). */
export function shiftAnchor(kind, anchor, direction) {
  if (kind === 'week') return addDays(anchor, 7 * direction);
  if (kind === 'month') return new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1);
  return new Date(anchor.getFullYear() + direction, 0, 1);
}

/**
 * Days of the range that have actually happened (start through today), at least 1.
 * Keeps "per week" averages honest for the current month/year.
 */
export function elapsedDaysInRange(range, today = new Date()) {
  const start = parseIsoDate(range.start);
  const end = parseIsoDate(range.end);
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const last = todayMidnight < end ? todayMidnight : end;
  const days = Math.round((last - start) / (24 * 60 * 60 * 1000)) + 1;
  return Math.max(1, days);
}
