import React, { useEffect } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { colors, spacing, radii, motion } from '~/theme/tokens';

type SkeletonProps = {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({ width, height, borderRadius = radii.sm, style }: SkeletonProps) {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: motion.slow * 2, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
    return () => cancelAnimation(opacity);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.light.border,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

/* ── Preset skeleton shapes ────────────────────────────────── */

export function SkeletonRow({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[skStyles.row, style]}>
      <Skeleton width={40} height={40} borderRadius={radii.md} />
      <View style={skStyles.rowText}>
        <Skeleton width="70%" height={14} />
        <Skeleton width="45%" height={12} />
      </View>
    </View>
  );
}

export function SkeletonTile({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[skStyles.tile, style]}>
      <Skeleton width={24} height={24} borderRadius={radii.sm} />
      <Skeleton width="60%" height={12} style={skStyles.tileLabel} />
      <Skeleton width="40%" height={18} />
    </View>
  );
}

export function SkeletonCard({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[skStyles.card, style]}>
      <View style={skStyles.cardHeader}>
        <Skeleton width={36} height={36} borderRadius={18} />
        <View style={skStyles.cardHeaderText}>
          <Skeleton width="55%" height={14} />
          <Skeleton width="35%" height={12} />
        </View>
      </View>
      <Skeleton width="90%" height={12} style={skStyles.cardBody} />
      <Skeleton width="70%" height={12} />
    </View>
  );
}

const skStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  tileLabel: {
    marginTop: spacing.xs,
  },
  card: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  cardHeaderText: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  cardBody: {
    marginBottom: spacing.xs,
  },
});
