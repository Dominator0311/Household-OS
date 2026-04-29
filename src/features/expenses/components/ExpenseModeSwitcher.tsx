import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { ExpenseMode } from '~/features/expenses/types';

const MODES: Array<{ key: ExpenseMode; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'insights', label: 'Insights' },
];

type Props = {
  mode: ExpenseMode;
  onChange: (mode: ExpenseMode) => void;
};

export function ExpenseModeSwitcher({ mode, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {MODES.map((item) => {
        const active = mode === item.key;
        return (
          <Pressable
            key={item.key}
            style={[styles.button, active && styles.buttonActive]}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radii.xl,
    backgroundColor: colors.light.canvas,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  button: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: colors.light.cobalt,
    ...shadows.md,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  labelActive: {
    color: colors.light.raised,
  },
});
