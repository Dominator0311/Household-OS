import React, { useMemo } from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { colors, spacing, fontSize, layout, shadows, radii } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { SectionErrorBoundary } from '~/components/ui';
import { EmptyState } from '~/components/ui/EmptyState';
import { TasksModeSwitcher } from '~/features/tasks/components/TasksModeSwitcher';
import { TodayView } from '~/features/tasks/components/TodayView';
import { CalendarView } from '~/features/tasks/components/CalendarView';
import { FocusTimerSheet } from '~/features/tasks/components/FocusTimerSheet';
import { useTasksWorkspace } from '~/features/tasks/useTasksWorkspace';
import { CheckSquare } from 'lucide-react-native';

export default function TasksWorkspaceScreen() {
  const w = useTasksWorkspace();

  const boundTask = useMemo(
    () => w.tasks.find((t) => t.id === w.focusTimer.boundTaskId),
    [w.tasks, w.focusTimer.boundTaskId],
  );

  // Empty state
  if (!w.isTasksLoading && w.tasks.length === 0 && !w.isTasksError) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={styles.title}>Tasks</Text>
        <TasksModeSwitcher mode={w.viewMode} onChange={w.setViewMode} />
        <EmptyState
          icon={CheckSquare}
          title="No tasks yet"
          subtitle="Add your first task to get started"
          actionLabel="Add task"
          onAction={w.openAddTask}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Tasks</Text>
      <TasksModeSwitcher mode={w.viewMode} onChange={w.setViewMode} />

      <SectionErrorBoundary label="today view">
        {w.viewMode === 'today' ? (
          <TodayView
            greeting={w.greeting}
            todayProgress={w.todayProgress}
            showDailyReview={w.showDailyReview}
            dailyReviewTasks={w.dailyReviewTasks}
            onDailyReviewAction={w.handleDailyReviewAction}
            onDismissReview={w.handleDismissReview}
            tasks={w.tasks}
            isRefetching={w.isTasksRefetching}
            onRefresh={w.refetchTasks}
            onToggle={w.handleToggleTask}
            onEdit={w.handleEditTask}
            onDelete={w.handleDeleteTask}
            habits={w.habitsWithStats}
            todayDoneCount={w.todayDoneCount}
            weekPercent={w.habitsOverview.weekPercent}
            habitsExpanded={w.habitsExpanded}
            onToggleHabitsExpanded={w.toggleHabitsExpanded}
            onToggleHabit={w.handleToggleHabit}
            onCreateHabit={w.handleCreateHabit}
            isHabitsLoading={w.isHabitsLoading}
            focusQueueTasks={w.focusQueueTasks}
            onStartFocusSession={w.openFocusTimer}
            onRemoveFromQueue={w.removeFromFocusQueue}
            onClearQueue={w.clearFocusQueue}
          />
        ) : null}
      </SectionErrorBoundary>

      <SectionErrorBoundary label="calendar view">
        {w.viewMode === 'calendar' ? (
          <CalendarView
            tasks={w.tasks}
            selectedDate={w.selectedCalendarDate}
            onSelectDate={w.setCalendarDate}
            onToggle={w.handleToggleTask}
            onEdit={w.handleEditTask}
            onDelete={w.handleDeleteTask}
            isLoading={w.isTasksLoading}
          />
        ) : null}
      </SectionErrorBoundary>

      {/* FAB */}
      <Pressable style={styles.fab} onPress={w.openAddTask} accessibilityLabel="Add task">
        <Plus size={28} color={colors.light.raised} strokeWidth={1.5} />
      </Pressable>

      {/* Focus Timer */}
      <FocusTimerSheet timer={w.focusTimer} boundTask={boundTask} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h2,
    color: colors.light.textPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  fab: {
    position: 'absolute',
    bottom: layout.fabBottom,
    right: layout.fabRight,
    width: layout.fabSize,
    height: layout.fabSize,
    borderRadius: layout.fabSize / 2,
    backgroundColor: colors.light.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
