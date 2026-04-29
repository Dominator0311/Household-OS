import { formatDate, isToday } from '~/utils/date';
import type { TimeFilter } from '~/features/expenses/types';

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseExpenseDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`);
}

export function getWeekRange(weeksAgo: number): { start: Date; end: Date } {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const thisMonday = new Date(now);
  thisMonday.setDate(now.getDate() - diffToMonday);
  thisMonday.setHours(0, 0, 0, 0);

  const start = new Date(thisMonday);
  start.setDate(thisMonday.getDate() - weeksAgo * 7);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  if (weeksAgo === 0) return { start, end: now };
  return { start, end };
}

export function getPreviousWeekRange(weeksAgo: number): { start: Date; end: Date } {
  return getWeekRange(weeksAgo + 1);
}

export function getMonthRange(year: number, month: number): { start: Date; end: Date } {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export function getPreviousMonth(year: number, month: number): { year: number; month: number } {
  return month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 };
}

export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

export function formatWeekLabel(weeksAgo: number): string {
  const { start, end } = getWeekRange(weeksAgo);
  return `${formatShortDate(start)} - ${formatShortDate(end)}`;
}

export function formatTimeFilterLabel(filter: TimeFilter): string {
  if (filter.mode === 'week') return formatWeekLabel(filter.weeksAgo);
  if (filter.mode === 'month') return `${MONTH_NAMES[filter.month]} ${filter.year}`;
  return `${formatShortDate(filter.from)} - ${formatShortDate(filter.to)}`;
}

export function formatExpenseDate(dateStr: string): string {
  return parseExpenseDate(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatLoggedDate(isoStr: string): string {
  const date = new Date(isoStr);
  const day = date.getDate();
  const month = MONTH_NAMES[date.getMonth()];
  const hours = date.getHours();
  const mins = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return `${day} ${month}, ${h12}:${mins} ${ampm}`;
}

export function isYesterday(dateStr: string): boolean {
  const date = parseExpenseDate(dateStr);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  );
}

export function isInWeek(dateStr: string, weeksAgo: number): boolean {
  const date = parseExpenseDate(dateStr);
  const { start, end } = getWeekRange(weeksAgo);
  return date >= start && date <= end;
}

export function isInMonth(dateStr: string, year: number, month: number): boolean {
  const date = parseExpenseDate(dateStr);
  return date.getFullYear() === year && date.getMonth() === month;
}

export function isInRange(dateStr: string, from: Date, to: Date): boolean {
  const date = parseExpenseDate(dateStr);
  const start = new Date(from);
  start.setHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setHours(23, 59, 59, 999);
  return date >= start && date <= end;
}

export function getSectionTitle(dateStr: string): string {
  if (isToday(dateStr)) return 'Today';
  if (isYesterday(dateStr)) return 'Yesterday';
  return formatDate(dateStr);
}
