import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type Props = {
  greeting: string;
  percent: number;
  doneCount: number;
  totalCount: number;
};

export function TodayProgressHeader({ greeting, percent, doneCount, totalCount }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.greeting}>{greeting}</Text>
        <Text style={styles.percent}>{percent}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={styles.label}>
        {doneCount} of {totalCount} tasks done today
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.xs,
  },
  greeting: {
    fontFamily: fontFamily.bold,
    fontSize: 17,
    color: colors.light.textPrimary,
  },
  percent: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h2,
    color: colors.light.cobalt,
  },
  track: {
    height: 6,
    backgroundColor: colors.light.cobaltWash,
    borderRadius: radii.pill,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.pill,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
});
