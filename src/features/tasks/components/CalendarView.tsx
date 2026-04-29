import React, { useMemo, useCallback } from 'react';
import { View, Text, ScrollView, FlatList, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { TaskRow } from '~/components/tasks/TaskRow';
import { SkeletonRow } from '~/components/ui/Skeleton';
import { getCalendarDayData, getTimelineBlocks } from '~/features/tasks/selectors/calendarSelectors';
import { getWeekDates, formatTimeSlot } from '~/features/tasks/utils/dateHelpers';
import type { Task } from '~/types/models';
import type { CalendarDayData, TimelineBlock } from '~/features/tasks/selectors/calendarSelectors';

type Props = {
  tasks: Task[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  isLoading: boolean;
};

export function CalendarView({
  tasks,
  selectedDate,
  onSelectDate,
  onToggle,
  onEdit,
  onDelete,
  isLoading,
}: Props) {
  const weekDates = useMemo(() => getWeekDates(), []);
  const dayData = useMemo(() => getCalendarDayData(tasks, weekDates), [tasks, weekDates]);
  const timeline = useMemo(() => getTimelineBlocks(tasks, selectedDate), [tasks, selectedDate]);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.due_date === selectedDate && t.status === 'due' && !t.due_time),
    [tasks, selectedDate],
  );

  const doneTasks = useMemo(
    () => tasks.filter((t) => t.due_date === selectedDate && t.status === 'done'),
    [tasks, selectedDate],
  );

  const overdueTasks = useMemo(
    () => {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      return tasks.filter((t) => t.status === 'due' && t.due_date && t.due_date < todayStr);
    },
    [tasks],
  );

  if (isLoading) {
    return (
      <View style={styles.pad}>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Day strip */}
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {dayData.map((day) => (
          <DayPill
            key={day.date}
            day={day}
            selected={day.date === selectedDate}
            onPress={() => onSelectDate(day.date)}
          />
        ))}
      </ScrollView>

      {/* Legend */}
      <View style={styles.legend}>
        {LEGEND.map((l) => (
          <View key={l.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: l.color }]} />
            <Text style={styles.legendText}>{l.label}</Text>
          </View>
        ))}
      </View>

      {/* Timeline blocks (tasks with due_time) */}
      {timeline.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          {timeline.map((block) => (
            <TimelineRow key={block.task.id} block={block} />
          ))}
        </View>
      ) : null}

      {/* Tasks without time */}
      {dayTasks.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tasks</Text>
          {dayTasks.map((t) => (
            <TaskRow key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </View>
      ) : null}

      {/* No tasks message */}
      {timeline.length === 0 && dayTasks.length === 0 && doneTasks.length === 0 ? (
        <Text style={styles.emptyText}>No tasks for this day</Text>
      ) : null}

      {/* Done */}
      {doneTasks.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Completed</Text>
          {doneTasks.map((t) => (
            <TaskRow key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </View>
      ) : null}

      {/* Overdue */}
      {overdueTasks.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.light.danger }]}>Overdue</Text>
          {overdueTasks.map((t) => (
            <TaskRow key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

// ── Sub-components ──

function DayPill({ day, selected, onPress }: { day: CalendarDayData; selected: boolean; onPress: () => void }) {
  const isToday = day.isToday;
  const active = selected || isToday;
  return (
    <Pressable
      style={[styles.dayPill, active && styles.dayPillActive]}
      onPress={onPress}
      accessibilityLabel={`${day.weekday} ${day.dayNum}. ${day.taskCount} tasks.`}
    >
      <Text style={[styles.dayWd, active && styles.dayWdActive]}>{day.weekday}</Text>
      <Text style={[styles.dayNum, active && styles.dayNumActive]}>{day.dayNum}</Text>
      {day.dotColors.length > 0 ? (
        <View style={styles.dotRow}>
          {day.dotColors.map((c, i) => (
            <View key={i} style={[styles.calDot, { backgroundColor: active ? '#fff' : c }]} />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

function TimelineRow({ block }: { block: TimelineBlock }) {
  const categoryStyles: Record<string, object> = {
    work: { backgroundColor: colors.light.cobaltWash, borderLeftColor: colors.light.cobalt },
    focus: { backgroundColor: colors.light.warningWash, borderLeftColor: colors.light.warning },
    personal: { backgroundColor: colors.light.successWash, borderLeftColor: colors.light.success },
    errand: { backgroundColor: colors.light.infoWash, borderLeftColor: colors.light.info },
  };
  return (
    <View style={styles.tlItem}>
      <Text style={styles.tlTime}>{formatTimeSlot(block.startTime)}</Text>
      <View style={[styles.tlBlock, categoryStyles[block.category]]}>
        <Text style={styles.tlTitle} numberOfLines={1}>{block.task.description}</Text>
        <Text style={styles.tlMeta}>
          {block.startTime} &middot; {block.task.priority !== 'normal' ? block.task.priority.toUpperCase() + ' · ' : ''}
          {block.task.tags.join(' ')}
        </Text>
      </View>
    </View>
  );
}

const LEGEND = [
  { label: 'Work', color: colors.light.cobalt },
  { label: 'Focus', color: colors.light.warning },
  { label: 'Personal', color: colors.light.success },
  { label: 'Errand', color: colors.light.info },
];

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  pad: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  strip: { gap: spacing.xs, paddingVertical: spacing.xs },
  dayPill: {
    alignItems: 'center',
    minWidth: 46,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.light.raised,
    ...shadows.sm,
  },
  dayPillActive: { backgroundColor: colors.light.cobalt },
  dayWd: { fontFamily: fontFamily.semibold, fontSize: 10, color: colors.light.textMuted, textTransform: 'uppercase' },
  dayWdActive: { color: 'rgba(255,255,255,0.7)' },
  dayNum: { fontFamily: fontFamily.bold, fontSize: 17, color: colors.light.textPrimary, marginTop: 2 },
  dayNumActive: { color: '#fff' },
  dotRow: { flexDirection: 'row', gap: 2, marginTop: 4 },
  calDot: { width: 5, height: 5, borderRadius: 2.5 },
  legend: { flexDirection: 'row', gap: spacing.md, marginVertical: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 3.5 },
  legendText: { fontFamily: fontFamily.semibold, fontSize: 10, color: colors.light.textMuted },
  section: { marginTop: spacing.md },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textMuted,
    textAlign: 'center',
    paddingVertical: spacing['3xl'],
  },
  tlItem: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  tlTime: { fontFamily: fontFamily.semibold, fontSize: fontSize.bodySecondary, color: colors.light.textMuted, width: 50, textAlign: 'right', paddingTop: spacing.sm },
  tlBlock: { flex: 1, padding: spacing.md, borderRadius: radii.md, borderLeftWidth: 3 },
  tlTitle: { fontFamily: fontFamily.semibold, fontSize: fontSize.bodySecondary, color: colors.light.textPrimary },
  tlMeta: { fontFamily: fontFamily.medium, fontSize: fontSize.label, color: colors.light.textMuted, marginTop: 2 },
});
