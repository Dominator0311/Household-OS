import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { colors, spacing, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { PillButton } from '~/components/ui/PillButton';

type ErrorStateProps = {
  message?: string;
  onRetry?: () => void;
};

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <AlertTriangle size={spacing['5xl']} color={colors.light.danger} strokeWidth={1.5} />
      <Text style={styles.title}>Failed to load</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <PillButton
          title="Retry"
          variant="primary"
          size="sm"
          onPress={onRetry}
          style={styles.button}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: spacing['5xl'],
    gap: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginTop: spacing.md,
  },
  message: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  button: {
    marginTop: spacing.lg,
  },
});
