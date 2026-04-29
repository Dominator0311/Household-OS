import React from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withDelay,
  interpolateColor,
} from 'react-native-reanimated';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type Props = {
  hasError: boolean;
  errorMessage?: string;
  children: React.ReactNode;
  shakeKey?: number;
};

export function ValidatedField({
  hasError,
  errorMessage = 'Required',
  children,
  shakeKey = 0,
}: Props) {
  const translateX = useSharedValue(0);
  const borderProgress = useSharedValue(0);
  const [showMessage, setShowMessage] = React.useState(false);
  const prevShakeKey = React.useRef(shakeKey);

  React.useEffect(() => {
    // Only trigger on shakeKey *change*, not on mount with a stale value
    if (shakeKey === prevShakeKey.current) return;
    prevShakeKey.current = shakeKey;

    if (hasError && shakeKey > 0) {
      translateX.value = withSequence(
        withTiming(-4, { duration: 50 }),
        withTiming(4, { duration: 50 }),
        withTiming(-3, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      );

      // Flash red border: show immediately, fade after 2s
      borderProgress.value = withSequence(
        withTiming(1, { duration: 100 }),
        withDelay(2000, withTiming(0, { duration: 400 })),
      );

      setShowMessage(true);
    }
  }, [shakeKey]);

  // Only clear message when the field is actually filled (hasError goes false)
  React.useEffect(() => {
    if (!hasError && showMessage) {
      setShowMessage(false);
      borderProgress.value = 0;
    }
  }, [hasError]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const borderStyle = useAnimatedStyle(() => ({
    borderWidth: 1.5,
    borderRadius: radii.md,
    borderColor: interpolateColor(
      borderProgress.value,
      [0, 1],
      ['transparent', colors.light.danger],
    ),
  }));

  return (
    <Animated.View style={shakeStyle}>
      <Animated.View style={borderStyle}>
        {children}
      </Animated.View>
      {showMessage && (
        <Text style={styles.errorText}>{errorMessage}</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  errorText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.danger,
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
  },
});
