import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { colors, spacing, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { useIsOnline } from '~/lib/networkStatus';

/**
 * Global offline indicator. Mounted once at the root layout. Purely visual
 * and informational — driven by the debounced `useIsOnline` hook so a
 * simulator probe race or a flaky carrier handover never causes a flash.
 *
 * Layout architecture (this is the part the previous version got wrong):
 *
 *   - The **container** is statically anchored at `insets.top + spacing.xs`,
 *     so it always sits *just below* the safe area / Dynamic Island. No
 *     animated translation on the container itself.
 *   - The **inner pill** measures its own height on first layout and then
 *     animates its `translateY` from `-pillHeight - 12` (fully tucked above
 *     the anchor and out of sight) to `0` (resting position).
 *
 * This separation of concerns — static layout for positioning, animated
 * transform for show/hide — guarantees the resting position is always
 * exactly under the safe area regardless of device, and the hidden state
 * always fully clears the visible area regardless of pill height.
 */
export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const online = useIsOnline();

  // Pill height is unknown until first layout. Start with a generous offset
  // so the pill is offscreen on the first frame even before measurement.
  const [pillHeight, setPillHeight] = useState<number>(48);
  const translateY = useRef(new Animated.Value(-(48 + 12))).current;

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: online ? -(pillHeight + 12) : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [online, pillHeight, translateY]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && h !== pillHeight) {
      setPillHeight(h);
      // If we're currently hidden, snap the resting offscreen position to
      // the new height immediately so the next show animation starts from
      // the correct origin.
      if (online) {
        translateY.setValue(-(h + 12));
      }
    }
  };

  return (
    <View
      pointerEvents="none"
      style={[styles.container, { top: insets.top + spacing.xs }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Animated.View
        style={[styles.pill, { transform: [{ translateY }] }]}
        onLayout={handleLayout}
      >
        <WifiOff size={14} color={colors.light.textPrimary} />
        <Text style={styles.text}>You're offline</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#FCEBC8',
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  text: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.textPrimary,
  },
});
