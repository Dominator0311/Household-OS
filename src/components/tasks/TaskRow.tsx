import React, { useCallback, useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Check, Trash2, CheckCircle, Undo2 } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { StatusPill } from '~/components/ui/StatusPill';
import { formatDueDate } from '~/utils/date';
import { lightImpact, mediumImpact } from '~/utils/haptics';
import type { Task } from '~/types/models';

const CHECKBOX_SIZE = 24;
const SWIPE_ACTION_WIDTH = 80;

type TaskRowProps = {
  task: Task;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

function isOverdue(task: Task): boolean {
  if (task.status !== 'due' || !task.due_date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(task.due_date + 'T00:00:00');
  return due < today;
}

function TaskRowInner({ task, onToggle, onEdit, onDelete }: TaskRowProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const swipeableRef = useRef<Swipeable>(null);
  const isDone = task.status === 'done';

  const handleToggle = useCallback(() => {
    lightImpact();
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
    onToggle(task);
  }, [task, onToggle, scaleAnim]);

  const handlePress = useCallback(() => {
    onEdit(task);
  }, [task, onEdit]);

  const handleSwipeDelete = useCallback(() => {
    mediumImpact();
    swipeableRef.current?.close();
    onDelete(task);
  }, [task, onDelete]);

  const handleSwipeToggle = useCallback(() => {
    lightImpact();
    swipeableRef.current?.close();
    onToggle(task);
  }, [task, onToggle]);

  const renderLeftActions = useCallback(() => (
    <Pressable
      style={styles.swipeRight}
      onPress={handleSwipeToggle}
      accessibilityLabel={isDone ? 'Mark as in progress' : 'Mark as done'}
      accessibilityRole="button"
    >
      {isDone ? (
        <Undo2 size={20} color={colors.light.raised} strokeWidth={2} />
      ) : (
        <CheckCircle size={20} color={colors.light.raised} strokeWidth={2} />
      )}
      <Text style={styles.swipeText}>{isDone ? 'Undo' : 'Done'}</Text>
    </Pressable>
  ), [isDone, handleSwipeToggle]);

  const renderRightActions = useCallback(() => (
    <Pressable
      style={styles.swipeLeft}
      onPress={handleSwipeDelete}
      accessibilityLabel="Delete task"
      accessibilityRole="button"
    >
      <Trash2 size={20} color={colors.light.raised} strokeWidth={2} />
      <Text style={styles.swipeText}>Delete</Text>
    </Pressable>
  ), [handleSwipeDelete]);

  const overdue = isOverdue(task);
  const dueDateText = formatDueDate(task.due_date);

  return (
    <Swipeable
      ref={swipeableRef}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      overshootLeft={false}
      overshootRight={false}
      friction={2}
    >
      <Pressable
        onPress={handlePress}
        accessibilityLabel={`${task.description}, ${task.priority} priority${dueDateText ? `, due ${dueDateText}` : ''}${isDone ? ', completed' : ''}`}
        accessibilityRole="button"
        accessibilityHint="Tap to edit, swipe right to toggle done, swipe left to delete"
        accessibilityActions={[
          { name: 'activate', label: 'Edit task' },
          { name: 'toggle', label: isDone ? 'Mark as in progress' : 'Mark as done' },
          { name: 'delete', label: 'Delete task' },
        ]}
        onAccessibilityAction={(event) => {
          switch (event.nativeEvent.actionName) {
            case 'activate':
              onEdit(task);
              break;
            case 'toggle':
              onToggle(task);
              break;
            case 'delete':
              onDelete(task);
              break;
          }
        }}
        style={styles.container}
      >
        <Pressable
          onPress={handleToggle}
          hitSlop={12}
          style={styles.checkboxHit}
          accessibilityLabel={isDone ? 'Mark as in progress' : 'Mark as done'}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isDone }}
        >
          <Animated.View
            style={[
              styles.checkbox,
              isDone && styles.checkboxDone,
              { transform: [{ scale: scaleAnim }] },
            ]}
          >
            {isDone && <Check size={14} color={colors.light.raised} strokeWidth={3} />}
          </Animated.View>
        </Pressable>

        <View style={[styles.content, isDone && styles.contentDone]}>
          <Text
            style={[
              styles.description,
              isDone && styles.descriptionDone,
            ]}
            numberOfLines={2}
          >
            {task.description}
          </Text>
          {dueDateText ? (
            <Text style={[styles.dueDate, overdue && styles.dueDateOverdue]}>
              {dueDateText}
              {task.due_time ? ` at ${task.due_time.slice(0, 5)}` : ''}
            </Text>
          ) : null}
          <View style={styles.pills}>
            {task.priority !== 'normal' ? (
              <StatusPill label={task.priority} variant={task.priority} size="sm" />
            ) : null}
            {task.energy_level !== 'medium' ? (
              <View style={[styles.pill, task.energy_level === 'high' ? styles.pillHigh : styles.pillLow]}>
                <Text style={[styles.pillText, task.energy_level === 'high' ? styles.pillHighText : styles.pillLowText]}>
                  {task.energy_level === 'high' ? 'High' : 'Low'}
                </Text>
              </View>
            ) : null}
            {task.tags.slice(0, 2).map((tag) => (
              <View key={tag} style={[styles.pill, styles.pillTag]}>
                <Text style={styles.pillTagText}>{tag}</Text>
              </View>
            ))}
            {task.tags.length > 2 ? (
              <View style={[styles.pill, styles.pillTag]}>
                <Text style={styles.pillTagText}>+{task.tags.length - 2}</Text>
              </View>
            ) : null}
            {task.subtasks.length > 0 ? (
              <View style={[styles.pill, styles.pillSub]}>
                <Text style={styles.pillSubText}>
                  {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

      </Pressable>
    </Swipeable>
  );
}

export const TaskRow = React.memo(TaskRowInner);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light.raised,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    ...shadows.md,
  },
  checkboxHit: {
    padding: spacing.xs,
    marginRight: spacing.md,
  },
  checkbox: {
    width: CHECKBOX_SIZE,
    height: CHECKBOX_SIZE,
    borderRadius: CHECKBOX_SIZE / 2,
    borderWidth: 2,
    borderColor: colors.light.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: colors.light.cobalt,
    borderColor: colors.light.cobalt,
  },
  content: {
    flex: 1,
    marginRight: spacing.sm,
  },
  contentDone: {
    opacity: 0.5,
  },
  description: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    lineHeight: fontSize.body * 1.35,
  },
  descriptionDone: {
    textDecorationLine: 'line-through',
    color: colors.light.textMuted,
  },
  dueDate: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginTop: spacing.xs,
  },
  dueDateOverdue: {
    color: colors.light.danger,
  },
  swipeRight: {
    backgroundColor: colors.light.success,
    justifyContent: 'center',
    alignItems: 'center',
    width: SWIPE_ACTION_WIDTH,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    flexDirection: 'column',
    gap: spacing.xs,
  },
  swipeLeft: {
    backgroundColor: colors.light.danger,
    justifyContent: 'center',
    alignItems: 'center',
    width: SWIPE_ACTION_WIDTH,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    flexDirection: 'column',
    gap: spacing.xs,
  },
  swipeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.raised,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: spacing.xs,
  },
  pill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  pillHigh: { backgroundColor: colors.light.dangerWash },
  pillHighText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.danger },
  pillLow: { backgroundColor: colors.light.successWash },
  pillLowText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.success },
  pillTag: { backgroundColor: colors.light.cobaltWash },
  pillTagText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.cobaltDeep },
  pillSub: { backgroundColor: colors.light.infoWash },
  pillSubText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.info },
  pillText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label },
});
