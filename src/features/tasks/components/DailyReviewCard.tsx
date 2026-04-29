import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { Task } from '~/types/models';

type Props = {
  tasks: Task[];
  onAction: (task: Task, action: 'done' | 'today' | 'later' | 'drop') => void;
  onDismiss: () => void;
};

export function DailyReviewCard({ tasks, onAction, onDismiss }: Props) {
  if (tasks.length === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{tasks.length} from yesterday</Text>
        <Pressable
          onPress={onDismiss}
          hitSlop={12}
          accessibilityLabel="Dismiss daily review"
        >
          <X size={18} color={colors.light.textMuted} />
        </Pressable>
      </View>
      {tasks.map((task) => (
        <View key={task.id} style={styles.item}>
          <Text style={styles.taskName} numberOfLines={1}>
            {task.description}
          </Text>
          <Text style={styles.meta}>
            Due {task.due_date} &middot; {task.task_type}
          </Text>
          <View style={styles.actions}>
            <Pressable
              style={[styles.btn, styles.btnToday]}
              onPress={() => onAction(task, 'today')}
            >
              <Text style={styles.btnTodayText}>Today</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.btnLater]}
              onPress={() => onAction(task, 'later')}
            >
              <Text style={styles.btnLaterText}>Later</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.btnDone]}
              onPress={() => onAction(task, 'done')}
            >
              <Text style={styles.btnDoneText}>Done</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.btnDrop]}
              onPress={() => onAction(task, 'drop')}
            >
              <Text style={styles.btnDropText}>Drop</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.light.warningWash,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.warning,
  },
  item: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(192,100,58,0.12)',
  },
  taskName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  meta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    marginBottom: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  btn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  btnToday: { backgroundColor: colors.light.cobaltWash },
  btnTodayText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.cobalt },
  btnLater: { backgroundColor: 'rgba(100,90,70,0.06)' },
  btnLaterText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.textMuted },
  btnDone: { backgroundColor: colors.light.successWash },
  btnDoneText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.success },
  btnDrop: { backgroundColor: colors.light.dangerWash },
  btnDropText: { fontFamily: fontFamily.semibold, fontSize: fontSize.label, color: colors.light.danger },
});
