import { StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from './tokens';
import { fontFamily } from './fonts';

export const createStyles = (scheme: 'light' | 'dark') => {
  const c = colors[scheme];

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: c.canvas,
    },
    card: {
      backgroundColor: c.raised,
      borderRadius: radii.lg,
      padding: spacing.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    glassCard: {
      backgroundColor: c.glass,
      borderRadius: radii.xl,
      padding: spacing.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      overflow: 'hidden',
    },
    h1: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.h1,
      color: c.textPrimary,
    },
    h2: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.h2,
      color: c.textPrimary,
    },
    h3: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.h3,
      color: c.textPrimary,
    },
    body: {
      fontFamily: fontFamily.medium,
      fontSize: fontSize.body,
      color: c.textPrimary,
    },
    bodySecondary: {
      fontFamily: fontFamily.medium,
      fontSize: fontSize.bodySecondary,
      color: c.textSecondary,
    },
    label: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.label,
      color: c.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    primaryButton: {
      backgroundColor: c.graphite,
      borderRadius: radii.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    primaryButtonText: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.body,
      color: '#FFFFFF',
    },
    secondaryButton: {
      backgroundColor: c.raised,
      borderRadius: radii.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    secondaryButtonText: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.body,
      color: c.textPrimary,
    },
  });
};
