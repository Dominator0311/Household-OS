import type { Habit, HabitCompletion } from '~/types/models';
import type { HabitDayStatus, HabitWithStats } from '~/features/tasks/types';

/**
 * Get the Mon-Sun date strings for the week containing `refDate`.
 */
function getWeekDateStrings(refDate: Date): string[] {
  const d = new Date(refDate);
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + mondayOffset);
  d.setHours(0, 0, 0, 0);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${dd}`);
    d.setDate(d.getDate() + 1);
  }
  return dates;
}

function todayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function computeHabitStats(
  habit: Habit,
  completions: HabitCompletion[],
): HabitWithStats {
  const today = todayDateStr();
  const weekDates = getWeekDateStrings(new Date());
  const completionSet = new Set(
    completions
      .filter((c) => c.habit_id === habit.id)
      .map((c) => c.completed_date),
  );

  // Week dots: 1=done, -1=missed (past day, not done), 0=future
  const weekDots: HabitDayStatus[] = weekDates.map((date) => {
    if (completionSet.has(date)) return 1;
    if (date < today) return -1;
    return 0;
  });

  const weekDone = weekDots.filter((d) => d === 1).length;
  const weekPossible = weekDots.filter((d) => d !== 0).length;
  const weekPercent = weekPossible > 0 ? Math.round((weekDone / weekPossible) * 100) : 0;

  // Streak: count consecutive completed dates ending at today or yesterday
  const allDates = completions
    .filter((c) => c.habit_id === habit.id)
    .map((c) => c.completed_date)
    .sort()
    .reverse();

  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;
  const checkDate = new Date();

  // Start from today and walk backwards
  for (let i = 0; i < 365; i++) {
    const y = checkDate.getFullYear();
    const m = String(checkDate.getMonth() + 1).padStart(2, '0');
    const d = String(checkDate.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;

    if (completionSet.has(dateStr)) {
      tempStreak++;
      if (i <= 1 || currentStreak > 0) currentStreak = tempStreak;
    } else {
      if (i === 0) {
        // Today not done yet — don't break streak, check yesterday
      } else {
        bestStreak = Math.max(bestStreak, tempStreak);
        tempStreak = 0;
        if (currentStreak > 0) break;
      }
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }
  bestStreak = Math.max(bestStreak, tempStreak, currentStreak);

  return {
    ...habit,
    completions: completions.filter((c) => c.habit_id === habit.id),
    currentStreak,
    bestStreak,
    weekPercent,
    weekDots,
  };
}

export function getHabitsOverview(habitsWithStats: HabitWithStats[]) {
  const active = habitsWithStats.filter((h) => h.is_active);
  const totalWeekDone = active.reduce(
    (sum, h) => sum + h.weekDots.filter((d) => d === 1).length,
    0,
  );
  const totalWeekPossible = active.reduce(
    (sum, h) => sum + h.weekDots.filter((d) => d !== 0).length,
    0,
  );
  const weekPercent =
    totalWeekPossible > 0 ? Math.round((totalWeekDone / totalWeekPossible) * 100) : 0;
  const bestStreak = active.length > 0 ? Math.max(...active.map((h) => h.bestStreak)) : 0;

  return {
    weekPercent,
    activeCount: active.length,
    bestStreak,
  };
}
