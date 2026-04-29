import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { HabitDayStatus } from '~/features/tasks/types';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Props = {
  name: string;
  streak: number;
  weekDots: HabitDayStatus[];
  onToggle?: (dayIndex: number) => void;
  compact?: boolean;
};

export function HabitDotGrid({ name, streak, weekDots, onToggle, compact }: Props) {
  return (
    <View style={compact ? styles.compactWrap : styles.wrap}>
      <View style={styles.header}>
        <Text style={compact ? styles.nameCompact : styles.name} numberOfLines={1}>
          {name}
        </Text>
        {streak > 0 ? (
          <Text style={styles.streak}>{streak}d</Text>
        ) : null}
      </View>
      <View style={styles.dotsRow}>
        {weekDots.map((status, i) => (
          <Pressable
            key={i}
            onPress={onToggle ? () => onToggle(i) : undefined}
            hitSlop={4}
            accessibilityLabel={`${DAY_LABELS[i]}: ${status === 1 ? 'done' : status === -1 ? 'missed' : 'upcoming'}`}
          >
            <View style={styles.dotCol}>
              {!compact ? (
                <Text style={styles.dayLabel}>{DAY_LABELS[i]}</Text>
              ) : null}
              <View
                style={[
                  compact ? styles.dotSmall : styles.dot,
                  status === 1 && styles.dotDone,
                  status === -1 && styles.dotMissed,
                  status === 0 && styles.dotEmpty,
                ]}
              />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  compactWrap: {
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    flex: 1,
  },
  nameCompact: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
    flex: 1,
  },
  streak: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.warning,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dotCol: {
    alignItems: 'center',
    gap: 3,
  },
  dayLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: 9,
    color: colors.light.textMuted,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  dotSmall: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotDone: {
    backgroundColor: colors.light.cobalt,
  },
  dotMissed: {
    backgroundColor: colors.light.dangerWash,
  },
  dotEmpty: {
    backgroundColor: colors.light.cobaltWash,
  },
});
