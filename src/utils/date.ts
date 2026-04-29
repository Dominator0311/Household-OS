export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

/**
 * Parse a date string safely in local time.
 * Date-only strings (YYYY-MM-DD) are appended with T00:00:00 to avoid UTC parsing.
 * Full ISO timestamps are parsed as-is.
 */
function parseLocal(dateStr: string): Date {
  if (dateStr.length === 10) return new Date(dateStr + 'T00:00:00');
  return new Date(dateStr);
}

/**
 * Format a local Date as a YYYY-MM-DD string using the **local** calendar
 * fields, NOT `toISOString().split('T')[0]`.
 *
 * `toISOString()` converts a Date to UTC. For any timezone ahead of UTC
 * (IST = UTC+5:30, and half the planet), a user who picks local midnight
 * on Friday and calls toISOString() gets "Thursday 18:30 UTC" back, whose
 * date portion is one day earlier than what the user meant. We have been
 * bitten by this twice already — once in add-expense.tsx (fixed in
 * commit bbc789e with an explicit comment) and once in add-task.tsx
 * (fixed in the same place this helper was introduced).
 *
 * Use this whenever you are storing a "day" (not an instant) in the DB —
 * expense_date, due_date, any `DATE` column.
 */
export function formatLocalDateString(date: Date): string {
  // Tripwire on Invalid Date. Without this, getFullYear()/getMonth()/getDate()
  // all return NaN, padStart is a no-op on "NaN", and the function silently
  // emits "NaN-NaN-NaN". That string would then be rejected by the Postgres
  // DATE column at insert time with a confusing cast error. Fail here
  // instead — the stack trace points at the bad caller, not at Supabase.
  if (Number.isNaN(date.getTime())) {
    throw new TypeError('formatLocalDateString: received an Invalid Date');
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isToday(dateStr: string): boolean {
  const date = parseLocal(dateStr);
  const now = new Date();
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
}

export function isThisWeek(dateStr: string): boolean {
  const date = parseLocal(dateStr);
  const now = new Date();
  // Monday-based week (India standard)
  const day = now.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);
  return date >= startOfWeek && date < endOfWeek;
}

export function isThisMonth(dateStr: string): boolean {
  const date = parseLocal(dateStr);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return '';
  const date = new Date(dueDate + 'T00:00:00');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (target.getTime() === today.getTime()) return 'Today';
  if (target.getTime() === tomorrow.getTime()) return 'Tomorrow';
  if (target.getTime() === yesterday.getTime()) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatDateLabel(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (target.getTime() === today.getTime()) return 'Today';
  if (target.getTime() === tomorrow.getTime()) return 'Tomorrow';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
