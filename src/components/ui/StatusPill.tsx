import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

// Color maps for different domains
const colorMaps = {
  // Order statuses
  submitted: { bg: colors.light.warningWash, text: colors.light.warning },
  accepted: { bg: colors.light.infoWash, text: colors.light.info },
  out_for_delivery: { bg: colors.light.cobaltWash, text: colors.light.cobalt },
  delivered: { bg: colors.light.successWash, text: colors.light.success },
  cancelled: { bg: colors.light.dangerWash, text: colors.light.danger },

  // Task priority
  normal: { bg: colors.light.canvas, text: colors.light.textMuted },
  important: { bg: colors.light.warningWash, text: colors.light.warning },
  urgent: { bg: colors.light.dangerWash, text: colors.light.danger },

  // Task status
  due: { bg: colors.light.infoWash, text: colors.light.info },
  done: { bg: colors.light.successWash, text: colors.light.success },

  // Expense verification
  pending: { bg: colors.light.warningWash, text: colors.light.warning },
  verified: { bg: colors.light.successWash, text: colors.light.success },
  claimed: { bg: colors.light.infoWash, text: colors.light.info },

  // Generic
  success: { bg: colors.light.successWash, text: colors.light.success },
  warning: { bg: colors.light.warningWash, text: colors.light.warning },
  danger: { bg: colors.light.dangerWash, text: colors.light.danger },
  info: { bg: colors.light.infoWash, text: colors.light.info },
  muted: { bg: colors.light.canvas, text: colors.light.textMuted },
} as const;

type Variant = keyof typeof colorMaps;
type Size = 'sm' | 'md';

type Props = {
  label: string;
  variant: Variant;
  size?: Size;
};

export function StatusPill({ label, variant, size = 'sm' }: Props) {
  const colorMap = colorMaps[variant] ?? colorMaps.muted;

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: colorMap.bg },
        size === 'md' && styles.sizeMd,
      ]}
      accessibilityRole="text"
      accessibilityLabel={`Status: ${label}`}
    >
      <Text
        style={[
          styles.label,
          { color: colorMap.text },
          size === 'md' && styles.labelMd,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  sizeMd: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
  labelMd: {
    fontSize: fontSize.bodySecondary,
  },
});
