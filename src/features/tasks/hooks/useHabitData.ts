import { useMemo } from 'react';
import { useHabits, useHabitCompletions } from '~/hooks/useHabits';
import { computeHabitStats, getHabitsOverview } from '~/features/tasks/selectors/habitSelectors';
import { getWeekRange } from '~/features/tasks/utils/dateHelpers';
import type { HabitWithStats } from '~/features/tasks/types';

export function useHabitData(userId: string | undefined) {
  const { from, to } = getWeekRange();

  const {
    data: habits = [],
    isLoading: isHabitsLoading,
    isError: isHabitsError,
  } = useHabits(userId);

  const {
    data: completions = [],
    isLoading: isCompletionsLoading,
  } = useHabitCompletions(userId, from, to);

  const habitsWithStats: HabitWithStats[] = useMemo(
    () =>
      habits
        .filter((h) => h.is_active)
        .map((h) => computeHabitStats(h, completions)),
    [habits, completions],
  );

  const habitsOverview = useMemo(
    () => getHabitsOverview(habitsWithStats),
    [habitsWithStats],
  );

  // Today's completed count for the collapsed habits strip
  const todayDoneCount = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;
    return completions.filter((c) => c.completed_date === todayStr).length;
  }, [completions]);

  return {
    habits,
    habitsWithStats,
    habitsOverview,
    todayDoneCount,
    isHabitsLoading: isHabitsLoading || isCompletionsLoading,
    isHabitsError,
  };
}
