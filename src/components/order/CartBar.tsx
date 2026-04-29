import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

const CART_BAR_GAP = 16;

/** Each thumbnail can be an image URL or an emoji fallback */
export type CartThumbnail = { type: 'image'; url: string } | { type: 'emoji'; value: string };

type Props = {
  itemCount: number;
  /** Up to 3 thumbnails for recent cart items (newest first) */
  recentThumbnails?: CartThumbnail[];
  /** Extra space above safe area (e.g., tab bar height, bottom bar height) */
  extraBottomOffset?: number;
  /** When true, render without absolute positioning — parent controls layout */
  inline?: boolean;
  onPress: () => void;
};

const entering = SlideInDown.damping(22).stiffness(180).mass(0.8);
const exiting = SlideOutDown.duration(200);

function PillContent({ thumbs, itemCount, onPress }: {
  thumbs: CartThumbnail[];
  itemCount: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.pill}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View cart: ${itemCount} items`}
    >
      {/* Left: thumbnail circles */}
      {thumbs.length > 0 && (
        <View style={styles.thumbnails}>
          {thumbs.map((thumb, i) => (
            <View
              key={i}
              style={[
                styles.thumbnail,
                i > 0 && { marginLeft: -8 },
                { zIndex: thumbs.length - i },
              ]}
            >
              {thumb.type === 'image' ? (
                <Image
                  source={{ uri: thumb.url }}
                  style={styles.thumbnailImage}
                  contentFit="cover"
                />
              ) : (
                <Text style={styles.thumbnailEmoji}>{thumb.value}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Center: View cart + item count, vertically stacked */}
      <View style={styles.textSection}>
        <Text style={styles.viewCartText}>View cart</Text>
        <Text style={styles.countText}>{itemCount} Item{itemCount !== 1 ? 's' : ''}</Text>
      </View>

      {/* Right: green arrow circle */}
      <View style={styles.arrowCircle}>
        <ChevronRight size={18} color={colors.light.raised} />
      </View>
    </Pressable>
  );
}

export function CartBar({ itemCount, recentThumbnails = [], extraBottomOffset = 0, inline = false, onPress }: Props) {
  const insets = useSafeAreaInsets();
  if (itemCount === 0) return null;

  const thumbs = recentThumbnails.slice(0, 3);

  // Inline mode: parent controls positioning, we just render the pill centered
  if (inline) {
    return (
      <Animated.View style={styles.inlineWrapper} entering={entering} exiting={exiting} pointerEvents="box-none">
        <PillContent thumbs={thumbs} itemCount={itemCount} onPress={onPress} />
      </Animated.View>
    );
  }

  // Default mode: self-managed absolute positioning from screen bottom
  const bottomOffset = extraBottomOffset > 0
    ? extraBottomOffset + CART_BAR_GAP
    : Math.max(insets.bottom, 12) + CART_BAR_GAP;

  return (
    <Animated.View style={[styles.wrapper, { bottom: bottomOffset }]} entering={entering} exiting={exiting}>
      <PillContent thumbs={thumbs} itemCount={itemCount} onPress={onPress} />
    </Animated.View>
  );
}

const THUMB_SIZE = 32;
const ARROW_SIZE = 34;

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
    elevation: 20,
  },
  inlineWrapper: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.sm,
    paddingRight: spacing.sm,
    gap: spacing.sm,
    ...shadows.lg,
  },
  thumbnails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbnail: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.light.cobalt,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    borderRadius: THUMB_SIZE / 2,
  },
  thumbnailEmoji: {
    fontSize: 14,
  },
  textSection: {
    paddingHorizontal: spacing.sm,
  },
  viewCartText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.raised,
  },
  countText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: 'rgba(255,255,255,0.75)',
  },
  arrowCircle: {
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    borderRadius: ARROW_SIZE / 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
