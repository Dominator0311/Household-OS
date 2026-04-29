import React, { useEffect, useRef } from 'react';
import { View, Pressable, Text, StyleSheet, Platform, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

let BlurView: React.ComponentType<any> | null = null;
try {
  BlurView = require('expo-blur').BlurView;
} catch {
  BlurView = null;
}

let Haptics: typeof import('expo-haptics') | null = null;
try {
  Haptics = require('expo-haptics');
} catch {
  Haptics = null;
}

function TabItem({
  isFocused,
  label,
  renderIcon,
  onPress,
  accessibilityLabel,
}: {
  isFocused: boolean;
  label: string;
  renderIcon: ((props: { focused: boolean; color: string; size: number }) => React.ReactNode) | undefined;
  onPress: () => void;
  accessibilityLabel: string | undefined;
}) {
  const expandAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    const anim = Animated.spring(expandAnim, {
      toValue: isFocused ? 1 : 0,
      useNativeDriver: false,
      speed: 14,
      bounciness: 2,
    });
    anim.start();
    return () => anim.stop();
  }, [isFocused, expandAnim]);

  // Animate: inactive = flex 1, active = flex 1.8
  const animatedFlex = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.8],
  });

  const labelOpacity = expandAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0, 1],
  });

  const labelScale = expandAnim.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0.6, 0.8, 1],
  });

  const bgOpacity = expandAnim;

  return (
    <Animated.View style={[styles.tab, { flex: animatedFlex }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={accessibilityLabel}
        style={styles.tabPressable}
      >
        {/* Active background */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.tabBg,
            { opacity: bgOpacity },
          ]}
        />

        {renderIcon?.({
          focused: isFocused,
          color: isFocused ? colors.light.raised : colors.light.textPrimary,
          size: 20,
        })}

        {isFocused && (
          <Animated.Text
            style={[
              styles.labelActive,
              {
                opacity: labelOpacity,
                transform: [{ scale: labelScale }],
              },
            ]}
            numberOfLines={1}
          >
            {label}
          </Animated.Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <View style={[styles.wrapper, { paddingBottom: bottomPadding }]}>
      <View style={styles.bar}>
        {/* Glass background */}
        {BlurView && Platform.OS !== 'web' ? (
          <BlurView intensity={40} tint="systemChromeMaterial" style={StyleSheet.absoluteFill} />
        ) : null}
        {/* barOverlay removed — systemChromeMaterial handles adaptive tinting */}

        {/* Tabs */}
        <View style={styles.tabs}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;

            const handlePress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (event.defaultPrevented) return;

              if (!isFocused) {
                // Switch to this tab
                if (Haptics) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                }
                navigation.navigate(route.name, route.params);
              } else {
                // Already on this tab — pop stack to root (default bottom-tab behavior)
                navigation.navigate(route.name, route.params);
              }
            };

            return (
              <TabItem
                key={route.key}
                isFocused={isFocused}
                label={label}
                renderIcon={options.tabBarIcon}
                onPress={handlePress}
                accessibilityLabel={options.tabBarAccessibilityLabel}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  bar: {
    width: '100%',
    borderRadius: radii.xxl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tabs: {
    flexDirection: 'row',
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.xs + 2,
  },
  tab: {
    height: 48,
  },
  tabPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.xl,
    gap: spacing.xs + 2,
    overflow: 'hidden',
  },
  tabBg: {
    backgroundColor: colors.light.graphite,
    borderRadius: radii.xl,
  },
  labelActive: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.raised,
    letterSpacing: 0.2,
  },
});
