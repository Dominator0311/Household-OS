/**
 * Tests for the date utilities. The load-bearing property here is
 * `formatLocalDateString` — it is the single guard against a class of
 * off-by-one bugs that has already bitten us twice (first fixed in
 * add-expense.tsx via commit bbc789e, then silently re-introduced in
 * add-task.tsx via the default `toISOString().split('T')[0]` idiom).
 *
 * `toISOString()` converts any Date to UTC. For a user in any timezone
 * ahead of UTC (IST = UTC+5:30, and everyone from UTC+1 eastwards), a
 * locally-picked midnight becomes the previous day in UTC, and the
 * date portion of that UTC string is off by one. We encode that invariant
 * here in tests so nobody regresses it a third time.
 */
import { formatLocalDateString } from './date';

describe('formatLocalDateString', () => {
  it('formats a simple local midnight as YYYY-MM-DD', () => {
    // April 10 2026 at local midnight. Whatever timezone Jest is in,
    // getFullYear/getMonth/getDate return these exact local fields.
    const date = new Date(2026, 3, 10); // month is 0-indexed: 3 = April
    expect(formatLocalDateString(date)).toBe('2026-04-10');
  });

  it('zero-pads single-digit months and days', () => {
    const date = new Date(2026, 0, 3); // January 3 2026
    expect(formatLocalDateString(date)).toBe('2026-01-03');
  });

  it('handles the last day of a month correctly', () => {
    const date = new Date(2026, 1, 28); // February 28 2026
    expect(formatLocalDateString(date)).toBe('2026-02-28');
  });

  it('handles a leap day', () => {
    const date = new Date(2028, 1, 29); // February 29 2028 (leap year)
    expect(formatLocalDateString(date)).toBe('2028-02-29');
  });

  it('handles year boundary (December 31)', () => {
    const date = new Date(2026, 11, 31); // December 31 2026
    expect(formatLocalDateString(date)).toBe('2026-12-31');
  });

  it('REGRESSION: returns the local calendar day, NOT the UTC day', () => {
    // Construct a Date that represents local midnight (month=3, day=10).
    // In *any* non-UTC timezone ahead of UTC (IST = UTC+5:30), calling
    // toISOString() on this would produce "2026-04-09T18:30:00.000Z",
    // whose date portion is "2026-04-09" — off by one day from the local
    // date the user picked.
    //
    // formatLocalDateString must return the LOCAL date "2026-04-10"
    // regardless of the host timezone. We do that by reading
    // getFullYear / getMonth / getDate, which are always local-calendar.
    const localMidnight = new Date(2026, 3, 10, 0, 0, 0, 0);
    expect(formatLocalDateString(localMidnight)).toBe('2026-04-10');

    // Sanity-check that the trap we are guarding against is real: we do
    // NOT assert the exact string from toISOString (that depends on the
    // Jest host timezone and CI might be on UTC), but we assert the
    // invariant "formatLocalDateString uses local fields, not UTC."
    // Concretely: getDate() is 10, and the output should contain "-10".
    expect(formatLocalDateString(localMidnight).endsWith('-10')).toBe(true);
  });

  it('handles a late-evening Date that straddles the UTC day boundary', () => {
    // 11:59pm local on April 10. In UTC-zones west of IST, this may still
    // be April 10 in UTC, but in UTC+ zones it would often flip to April 11.
    // Either way, the LOCAL date is April 10, and that is what the function
    // must return.
    const lateEvening = new Date(2026, 3, 10, 23, 59, 0, 0);
    expect(formatLocalDateString(lateEvening)).toBe('2026-04-10');
  });

  it('throws TypeError on an Invalid Date rather than emitting "NaN-NaN-NaN"', () => {
    // Guard against a buggy caller passing an Invalid Date. Without the
    // tripwire, getFullYear/getMonth/getDate return NaN, padStart becomes a
    // no-op on "NaN" (already ≥ 2 chars), and the function returns the
    // literal string "NaN-NaN-NaN" — which then hits the Postgres DATE
    // column at insert time and fails with a confusing cast error at the
    // wrong layer. We'd rather fail here, with a stack trace pointing at
    // the caller.
    const invalid = new Date('definitely-not-a-date');
    expect(Number.isNaN(invalid.getTime())).toBe(true); // sanity check
    expect(() => formatLocalDateString(invalid)).toThrow(TypeError);
  });
});
