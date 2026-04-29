import React from 'react';
import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  value: string;
  trend?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function SummaryTile({ icon: Icon, label, value, trend, onPress, style }: Props) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 200 });
  };

  if (onPress) {
    return (
      <AnimatedPressable
        style={[styles.card, animatedStyle, style]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}${trend ? `, trend ${trend}` : ''}`}
      >
        <SummaryTileContent icon={Icon} label={label} value={value} trend={trend} />
      </AnimatedPressable>
    );
  }

  return (
    <View style={[styles.card, style]} accessibilityRole="summary">
      <SummaryTileContent icon={Icon} label={label} value={value} trend={trend} />
    </View>
  );
}

function SummaryTileContent({
  icon: Icon,
  label,
  value,
  trend,
}: {
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  value: string;
  trend?: string;
}) {
  return (
    <>
      <View style={styles.iconCircle}>
        <Icon size={18} color={colors.light.cobalt} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <View style={styles.footer}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        {trend ? <Text style={styles.trend}>{trend}</Text> : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  value: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    flex: 1,
  },
  trend: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.success,
  },
});
