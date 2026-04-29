/**
 * Task-specific date utilities. All functions return YYYY-MM-DD strings
 * to stay consistent with the Supabase `DATE` column format.
 */

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getTodayDateString(): string {
  return toDateStr(new Date());
}

export function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toDateStr(d);
}

/**
 * Returns Mon-Sun date strings for the week containing `ref`.
 */
export function getWeekDates(ref: Date = new Date()): string[] {
  const d = new Date(ref);
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + mondayOffset);
  d.setHours(0, 0, 0, 0);

  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(toDateStr(d));
    d.setDate(d.getDate() + 1);
  }
  return dates;
}

/**
 * Format "09:00" or "09:00:00" → "9 AM", "14:30" → "2:30 PM"
 */
export function formatTimeSlot(time: string): string {
  const [hStr, mStr] = time.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${pad(m)} ${suffix}`;
}

export function isSameDay(a: string, b: string): boolean {
  return a === b;
}

/**
 * Get the start (Monday) and end (Sunday) date strings for the current week.
 */
export function getWeekRange(): { from: string; to: string } {
  const dates = getWeekDates();
  return { from: dates[0], to: dates[6] };
}
