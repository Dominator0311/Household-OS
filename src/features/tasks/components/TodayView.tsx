import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, SectionList, RefreshControl, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { FilterDropdown } from '~/components/ui/FilterDropdown';
import { TaskRow } from '~/components/tasks/TaskRow';
import { SectionErrorBoundary } from '~/components/ui';
import { TodayProgressHeader } from './TodayProgressHeader';
import { DailyReviewCard } from './DailyReviewCard';
import { HabitsSection } from './HabitsSection';
import { FocusQueueStrip } from './FocusQueueStrip';
import { filterTasks, groupTasksByBucket } from '~/features/tasks/selectors/taskSelectors';
import type { Task } from '~/types/models';
import type { HabitWithStats } from '~/features/tasks/types';

const STATUS_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'due', label: 'In Progress' },
  { key: 'done', label: 'Completed' },
];

const PRIORITY_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'normal', label: 'Normal' },
  { key: 'important', label: 'Important' },
  { key: 'urgent', label: 'Urgent' },
];

type Props = {
  // Progress
  greeting: string;
  todayProgress: { percent: number; doneCount: number; totalCount: number };
  // Daily review
  showDailyReview: boolean;
  dailyReviewTasks: Task[];
  onDailyReviewAction: (task: Task, action: 'done' | 'today' | 'later' | 'drop') => void;
  onDismissReview: () => void;
  // Tasks
  tasks: Task[];
  isRefetching: boolean;
  onRefresh: () => void;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  // Habits
  habits: HabitWithStats[];
  todayDoneCount: number;
  weekPercent: number;
  habitsExpanded: boolean;
  onToggleHabitsExpanded: () => void;
  onToggleHabit: (habitId: string, date: string) => void;
  onCreateHabit: (name: string) => void;
  isHabitsLoading: boolean;
  // Focus queue
  focusQueueTasks: Task[];
  onStartFocusSession: (taskId: string) => void;
  onRemoveFromQueue: (taskId: string) => void;
  onClearQueue: () => void;
};

export function TodayView({
  greeting,
  todayProgress,
  showDailyReview,
  dailyReviewTasks,
  onDailyReviewAction,
  onDismissReview,
  tasks,
  isRefetching,
  onRefresh,
  onToggle,
  onEdit,
  onDelete,
  habits,
  todayDoneCount,
  weekPercent,
  habitsExpanded,
  onToggleHabitsExpanded,
  onToggleHabit,
  onCreateHabit,
  isHabitsLoading,
  focusQueueTasks,
  onStartFocusSession,
  onRemoveFromQueue,
  onClearQueue,
}: Props) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const filtered = useMemo(
    () => filterTasks(tasks, statusFilter, priorityFilter),
    [tasks, statusFilter, priorityFilter],
  );

  const sections = useMemo(
    () => groupTasksByBucket(filtered, 'all'),
    [filtered],
  );

  const renderTask = useCallback(
    ({ item }: { item: Task }) => (
      <TaskRow
        task={item}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    ),
    [onToggle, onEdit, onDelete],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: { title: string; bucket: string } }) => (
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionDot, { backgroundColor: sectionColor(section.bucket) }]} />
        <Text style={styles.sectionTitle}>{section.title}</Text>
      </View>
    ),
    [],
  );

  const ListHeader = useMemo(
    () => (
      <View>
        {showDailyReview ? (
          <DailyReviewCard
            tasks={dailyReviewTasks}
            onAction={onDailyReviewAction}
            onDismiss={onDismissReview}
          />
        ) : null}

        <TodayProgressHeader
          greeting={greeting}
          percent={todayProgress.percent}
          doneCount={todayProgress.doneCount}
          totalCount={todayProgress.totalCount}
        />

        <SectionErrorBoundary label="habits">
          <HabitsSection
            habits={habits}
            todayDoneCount={todayDoneCount}
            weekPercent={weekPercent}
            expanded={habitsExpanded}
            onToggleExpanded={onToggleHabitsExpanded}
            onToggleHabit={onToggleHabit}
            onCreateHabit={onCreateHabit}
            isLoading={isHabitsLoading}
          />
        </SectionErrorBoundary>

        <FocusQueueStrip
          tasks={focusQueueTasks}
          onStartSession={onStartFocusSession}
          onRemove={onRemoveFromQueue}
          onClear={onClearQueue}
        />

        <View style={styles.filterRow}>
          <FilterDropdown label="Status" options={STATUS_OPTIONS} activeKey={statusFilter} onSelect={setStatusFilter} />
          <FilterDropdown label="Priority" options={PRIORITY_OPTIONS} activeKey={priorityFilter} onSelect={setPriorityFilter} />
        </View>
      </View>
    ),
    [
      showDailyReview, dailyReviewTasks, onDailyReviewAction, onDismissReview,
      greeting, todayProgress,
      habits, todayDoneCount, weekPercent, habitsExpanded, onToggleHabitsExpanded, onToggleHabit, onCreateHabit, isHabitsLoading,
      focusQueueTasks, onStartFocusSession, onRemoveFromQueue, onClearQueue,
      statusFilter, priorityFilter,
    ],
  );

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => item.id}
      renderItem={renderTask}
      renderSectionHeader={renderSectionHeader}
      ListHeaderComponent={ListHeader}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.light.cobalt} />
      }
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
    />
  );
}

function sectionColor(bucket: string): string {
  const map: Record<string, string> = {
    overdue: colors.light.danger,
    today: colors.light.cobalt,
    tomorrow: colors.light.info,
    this_week: colors.light.success,
    later: colors.light.textMuted,
    no_date: colors.light.textMuted,
  };
  return map[bucket] ?? colors.light.textMuted;
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
