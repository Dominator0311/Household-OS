import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Sentry from '@sentry/react-native';
import { AlertCircle } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type Props = {
  /** Used in the fallback message and in the Sentry breadcrumb. */
  label: string;
  children: ReactNode;
  /**
   * Called when the user taps Retry. Should reset whatever data source the
   * section depends on (e.g. a TanStack Query refetch). Optional — without
   * it, the boundary just remounts its children.
   */
  onRetry?: () => void;
};

type State = {
  hasError: boolean;
};

/**
 * Section-level error boundary. The app's root <ErrorBoundary> catches
 * truly catastrophic crashes; this one is meant to be wrapped around
 * individual screen sections (a dashboard widget, a list, a card stack)
 * so that one broken section never whites out an entire tab.
 *
 * Reset semantics: a tap on Retry clears local error state AND calls the
 * supplied onRetry callback (typically a query refetch). React's reconciler
 * will re-mount the children on the next render.
 */
export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Sentry.captureException(error, {
      tags: { boundary: 'section', section: this.props.label },
      contexts: { react: { componentStack: info.componentStack ?? '' } },
    });
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container} accessibilityRole="alert">
          <AlertCircle size={18} color={colors.light.textMuted} />
          <Text style={styles.text}>Couldn't load this section.</Text>
          <Pressable
            onPress={this.handleRetry}
            style={styles.retry}
            accessibilityRole="button"
            accessibilityLabel={`Retry loading ${this.props.label}`}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.border,
    backgroundColor: colors.light.raised,
  },
  text: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  retry: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.light.cobalt,
  },
  retryText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },
});
