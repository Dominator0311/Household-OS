import { useMemo, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '~/hooks/useAuth';
import type { Task } from '~/types/models';
import { useTasksUiStore } from '~/stores/useTasksUiStore';
import { useTaskData } from '~/features/tasks/hooks/useTaskData';
import { useHabitData } from '~/features/tasks/hooks/useHabitData';
import { useTaskActions } from '~/features/tasks/hooks/useTaskActions';
import { useHabitActions } from '~/features/tasks/hooks/useHabitActions';
import { useFocusTimer } from '~/features/tasks/hooks/useFocusTimer';
import { getTodayDateString } from '~/features/tasks/utils/dateHelpers';

export function useTasksWorkspace() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id;

  // ── Sub-hooks ──
  const taskData = useTaskData(userId);
  const habitData = useHabitData(userId);
  const taskActions = useTaskActions();
  const habitActions = useHabitActions();
  const focusTimer = useFocusTimer();

  // ── UI store ──
  const viewMode = useTasksUiStore((s) => s.viewMode);
  const setViewMode = useTasksUiStore((s) => s.setViewMode);
  const focusQueue = useTasksUiStore((s) => s.focusQueue);
  const addToFocusQueue = useTasksUiStore((s) => s.addToFocusQueue);
  const removeFromFocusQueue = useTasksUiStore((s) => s.removeFromFocusQueue);
  const clearFocusQueue = useTasksUiStore((s) => s.clearFocusQueue);
  const dailyReviewDismissedDate = useTasksUiStore((s) => s.dailyReviewDismissedDate);
  const dismissDailyReview = useTasksUiStore((s) => s.dismissDailyReview);
  const selectedCalendarDate = useTasksUiStore((s) => s.selectedCalendarDate);
  const setCalendarDate = useTasksUiStore((s) => s.setCalendarDate);
  const habitsExpanded = useTasksUiStore((s) => s.habitsExpanded);
  const toggleHabitsExpanded = useTasksUiStore((s) => s.toggleHabitsExpanded);

  // ── Reconcile stale focus queue ──
  const activeFocusQueue = useMemo(
    () => focusQueue.filter((id) => taskData.activeTasks.some((t) => t.id === id)),
    [focusQueue, taskData.activeTasks],
  );

  const focusQueueTasks = useMemo(
    () => activeFocusQueue
      .map((id) => taskData.activeTasks.find((t) => t.id === id))
      .filter((t): t is Task => t !== undefined),
    [activeFocusQueue, taskData.activeTasks],
  );

  // ── Daily review visibility ──
  const showDailyReview =
    dailyReviewDismissedDate !== getTodayDateString() &&
    taskData.dailyReviewTasks.length > 0;

  const handleDismissReview = useCallback(() => {
    dismissDailyReview(getTodayDateString());
  }, [dismissDailyReview]);

  // ── Navigation ──
  const openAddTask = useCallback(() => {
    router.push('/modals/add-task');
  }, [router]);

  const openFocusTimer = useCallback(
    (taskId: string) => {
      focusTimer.start(taskId);
    },
    [focusTimer],
  );

  return {
    // View state
    viewMode,
    setViewMode,

    // Task data
    ...taskData,

    // Habit data
    ...habitData,

    // Task actions
    ...taskActions,

    // Habit actions
    ...habitActions,

    // Focus timer
    focusTimer,

    // Focus queue
    activeFocusQueue,
    focusQueueTasks,
    addToFocusQueue,
    removeFromFocusQueue,
    clearFocusQueue,

    // Daily review
    showDailyReview,
    handleDismissReview,

    // Calendar
    selectedCalendarDate,
    setCalendarDate,

    // Habits section
    habitsExpanded,
    toggleHabitsExpanded,

    // Navigation
    openAddTask,
    openFocusTimer,
  };
}
