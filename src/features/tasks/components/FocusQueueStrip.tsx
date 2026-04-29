import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Play, X } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { Task } from '~/types/models';

type Props = {
  tasks: Task[];
  onStartSession: (taskId: string) => void;
  onRemove: (taskId: string) => void;
  onClear: () => void;
};

const EST_MINUTES_PER_TASK = 30;

export function FocusQueueStrip({ tasks, onStartSession, onRemove, onClear }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (tasks.length === 0) return null;

  const totalMin = tasks.length * EST_MINUTES_PER_TASK;
  const timeLabel = totalMin >= 60
    ? `${Math.floor(totalMin / 60)}h ${totalMin % 60}m`
    : `${totalMin}m`;

  if (!expanded) {
    return (
      <Pressable
        style={styles.collapsed}
        onPress={() => setExpanded(true)}
        accessibilityLabel={`Focus queue: ${tasks.length} tasks, about ${timeLabel}. Tap to expand.`}
      >
        <Text style={styles.collapsedText}>
          {tasks.length} queued &middot; ~{timeLabel}
        </Text>
        <Pressable
          style={styles.startBtnSmall}
          onPress={() => onStartSession(tasks[0].id)}
          hitSlop={8}
        >
          <Play size={12} color={colors.light.raised} />
          <Text style={styles.startTextSmall}>Start</Text>
        </Pressable>
      </Pressable>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Focus Queue</Text>
        <Pressable onPress={() => setExpanded(false)} hitSlop={8}>
          <Text style={styles.collapseText}>Collapse</Text>
        </Pressable>
      </View>

      {tasks.map((task, i) => (
        <View key={task.id} style={[styles.item, i === 0 && styles.itemCurrent]}>
          <Text style={styles.itemNum}>{i + 1}</Text>
          <Text style={styles.itemName} numberOfLines={1}>{task.description}</Text>
          <Text style={styles.itemTime}>{EST_MINUTES_PER_TASK}m</Text>
          <Pressable onPress={() => onRemove(task.id)} hitSlop={8}>
            <X size={14} color={colors.light.textMuted} />
          </Pressable>
        </View>
      ))}

      <Pressable
        style={styles.startBtn}
        onPress={() => onStartSession(tasks[0].id)}
      >
        <Play size={16} color={colors.light.raised} />
        <Text style={styles.startText}>Start Focus Session</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  collapsed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light.cobaltWash,
    borderRadius: radii.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  collapsedText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobaltDeep,
  },
  startBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.light.cobalt,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  startTextSmall: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.raised,
  },
  card: {
    backgroundColor: colors.light.cobaltWash,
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
    color: colors.light.cobaltDeep,
  },
  collapseText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  itemCurrent: {
    borderLeftWidth: 3,
    borderLeftColor: colors.light.cobalt,
  },
  itemNum: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
    width: 18,
    textAlign: 'center',
  },
  itemName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
    flex: 1,
  },
  itemTime: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  startText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.raised,
  },
});
