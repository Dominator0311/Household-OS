import React, { useCallback, useRef } from 'react';
import {
  Pressable,
  Text,
  Animated,
  StyleSheet,
  ActivityIndicator,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

let Haptics: typeof import('expo-haptics') | null = null;
try {
  Haptics = require('expo-haptics');
} catch {
  Haptics = null;
}

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

type Props = {
  title: string;
  variant?: Variant;
  size?: Size;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ComponentType<{ size: number; color: string }>;
  iconPosition?: 'left' | 'right';
  style?: StyleProp<ViewStyle>;
};

const sizeStyles = {
  sm: { paddingVertical: spacing.xs + 2, paddingHorizontal: spacing.md, fontSize: fontSize.bodySecondary },
  md: { paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.xl, fontSize: fontSize.body },
  lg: { paddingVertical: spacing.md, paddingHorizontal: spacing['2xl'], fontSize: fontSize.body },
} as const;

export function PillButton({
  title,
  variant = 'primary',
  size = 'md',
  onPress,
  loading = false,
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  style,
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  const handlePressIn = useCallback(() => {
    animRef.current?.stop();
    animRef.current = Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    });
    animRef.current.start();
  }, [scale]);

  const handlePressOut = useCallback(() => {
    animRef.current?.stop();
    animRef.current = Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    });
    animRef.current.start();
  }, [scale]);

  const handlePress = useCallback(() => {
    if (Haptics) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  }, [onPress]);

  const variantStyle = variantStyles[variant];
  const sizeConfig = sizeStyles[size];
  const isDisabled = disabled || loading;
  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: isDisabled }}
        style={[
          styles.base,
          {
            paddingVertical: sizeConfig.paddingVertical,
            paddingHorizontal: sizeConfig.paddingHorizontal,
          },
          variantStyle.container,
          isDisabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={variantStyle.textColor} />
        ) : (
          <View style={styles.inner}>
            {Icon && iconPosition === 'left' && (
              <Icon size={iconSize} color={variantStyle.textColor} />
            )}
            <Text
              style={[
                styles.label,
                { fontSize: sizeConfig.fontSize, color: variantStyle.textColor },
              ]}
            >
              {title}
            </Text>
            {Icon && iconPosition === 'right' && (
              <Icon size={iconSize} color={variantStyle.textColor} />
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const variantStyles = {
  primary: {
    container: {
      backgroundColor: colors.light.graphite,
    } as ViewStyle,
    textColor: colors.light.raised,
  },
  secondary: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: colors.light.cobalt,
    } as ViewStyle,
    textColor: colors.light.cobalt,
  },
  ghost: {
    container: {
      backgroundColor: 'transparent',
    } as ViewStyle,
    textColor: colors.light.cobalt,
  },
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    fontFamily: fontFamily.semibold,
  },
  disabled: {
    opacity: 0.5,
  },
});
