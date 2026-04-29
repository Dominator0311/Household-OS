import { useMemo } from 'react';
import { useTasks } from '~/hooks/useTasks';
import {
  filterTasks,
  getDailyReviewTasks,
  getGreeting,
  getTodayProgress,
  groupTasksByBucket,
} from '~/features/tasks/selectors/taskSelectors';
import type { Task } from '~/types/models';

export function useTaskData(userId: string | undefined) {
  const {
    data: tasks = [],
    isLoading: isTasksLoading,
    isError: isTasksError,
    isRefetching: isTasksRefetching,
    refetch: refetchTasks,
  } = useTasks(userId);

  const activeTasks = useMemo(
    () => tasks.filter((t: Task) => t.status === 'due'),
    [tasks],
  );

  const todayProgress = useMemo(() => getTodayProgress(tasks), [tasks]);
  const dailyReviewTasks = useMemo(() => getDailyReviewTasks(tasks), [tasks]);
  const greeting = getGreeting();

  return {
    tasks,
    activeTasks,
    todayProgress,
    dailyReviewTasks,
    greeting,
    isTasksLoading,
    isTasksError,
    isTasksRefetching,
    refetchTasks,
    // Expose for sub-views to apply their own filters
    filterTasks,
    groupTasksByBucket,
  };
}
