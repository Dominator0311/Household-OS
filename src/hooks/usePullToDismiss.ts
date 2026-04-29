import { useCallback } from 'react';
import { useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withTiming,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';

const DISMISS_THRESHOLD = 120;
const VELOCITY_THRESHOLD = 800;
const DISMISS_DURATION = 250;

/**
 * Provides pull-to-dismiss behavior for a scrollable screen presented
 * as a transparentModal.
 *
 * When the ScrollView is at offset 0 and the user drags down, the screen
 * translates vertically with a subtle scale-down. A backdrop overlay fades
 * out to reveal the previous screen. Past a threshold it dismisses;
 * otherwise it snaps back.
 *
 * Returns:
 * - panGesture / scrollViewGesture — attach to GestureDetectors
 * - scrollHandler — attach to Animated.ScrollView onScroll
 * - contentAnimatedStyle — apply to the Animated.View wrapping content
 * - backdropAnimatedStyle — apply to a backdrop Animated.View behind content
 */
export function usePullToDismiss() {
  const router = useRouter();
  const { height: screenHeight } = useWindowDimensions();

  const scrollOffset = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isDismissing = useSharedValue(false);

  const dismiss = useCallback(() => {
    router.dismiss();
  }, [router]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollOffset.value = event.contentOffset.y;
    },
  });

  // Native gesture ref for the ScrollView — used for simultaneous coordination
  const scrollViewGesture = Gesture.Native();

  const panGesture = Gesture.Pan()
    .activeOffsetY([0, 15]) // only activate on downward drag past 15pt
    .failOffsetY(-10) // fail immediately if dragging upward
    .simultaneousWithExternalGesture(scrollViewGesture)
    .onUpdate((event) => {
      if (isDismissing.value) return;
      // Only translate when scroll is at or above the top
      if (scrollOffset.value <= 0 && event.translationY > 0) {
        translateY.value = event.translationY;
      }
    })
    .onFinalize((event) => {
      if (isDismissing.value) return;

      const shouldDismiss =
        translateY.value > DISMISS_THRESHOLD ||
        event.velocityY > VELOCITY_THRESHOLD;

      if (shouldDismiss && translateY.value > 0) {
        isDismissing.value = true;
        translateY.value = withTiming(
          screenHeight,
          { duration: DISMISS_DURATION },
          () => {
            runOnJS(dismiss)();
          },
        );
      } else {
        translateY.value = withTiming(0, { duration: 200 });
      }
    });

  // Content: translates down during drag
  const contentAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Backdrop: sits behind content, fades from dark to transparent
  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, screenHeight * 0.4],
      [1, 0],
      'clamp',
    ),
  }));

  return {
    panGesture,
    scrollViewGesture,
    scrollHandler,
    contentAnimatedStyle,
    backdropAnimatedStyle,
  };
}
