import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Plus, Minus } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import { CATEGORY_COLORS, DEFAULT_PRODUCT_COLOR } from '~/utils/products';
import type { VendorProduct } from '~/types/models';

type Props = {
  product: VendorProduct;
  quantity: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onPress?: () => void;
  /** Smaller text for compact contexts like checkout suggestions */
  compact?: boolean;
};

export const ProductCard = React.memo(function ProductCard({
  product,
  quantity,
  onAdd,
  onIncrement,
  onDecrement,
  onPress,
  compact = false,
}: Props) {
  const scale = useSharedValue(1);
  const placeholderColor = CATEGORY_COLORS[product.category ?? 'General'] ?? DEFAULT_PRODUCT_COLOR;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  React.useEffect(() => {
    if (quantity === 0) {
      scale.value = 1;
    }
  }, [quantity, scale]);

  const handleAdd = useCallback(() => {
    scale.value = 0.9;
    scale.value = withSpring(1, { damping: 12, stiffness: 300 });
    onAdd();
  }, [onAdd, scale]);

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${product.name} details`}
    >
      {/* Image area with overlapping ADD button */}
      <View style={styles.imageWrapper}>
        <View style={[styles.imageArea, { backgroundColor: placeholderColor }]}>
          {product.image_url ? (
            <Image
              source={{ uri: product.image_url }}
              style={styles.productImage}
              contentFit="cover"
            />
          ) : (
            <Text style={styles.placeholderIcon}>
              {product.icon ?? '📦'}
            </Text>
          )}

          {/* Badge (e.g., "NEW", "ORGANIC") */}
          {product.badge && (
            <View style={styles.badgeOverlay}>
              <Text style={styles.badgeText}>{product.badge}</Text>
            </View>
          )}
        </View>

        {/* ADD / Stepper — bottom-right, overlapping image edge */}
        <View style={styles.actionContainer}>
          {quantity === 0 ? (
            <Animated.View style={animatedStyle}>
              <Pressable
                style={styles.addButton}
                onPress={handleAdd}
                accessibilityRole="button"
                accessibilityLabel={`Add ${product.name}`}
              >
                <Text style={styles.addText}>ADD</Text>
              </Pressable>
            </Animated.View>
          ) : (
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepButton}
                onPress={onDecrement}
                accessibilityRole="button"
                accessibilityLabel="Decrease quantity"
              >
                <Minus size={14} color={colors.light.raised} />
              </Pressable>
              <Text style={styles.qty}>{quantity}</Text>
              <Pressable
                style={styles.stepButton}
                onPress={onIncrement}
                accessibilityRole="button"
                accessibilityLabel="Increase quantity"
              >
                <Plus size={14} color={colors.light.raised} />
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Product info */}
      <View style={styles.info}>
        {/* Unit/weight badge */}
        {product.unit && (
          <View style={styles.unitBadge}>
            <Text style={styles.unitText}>{product.unit}</Text>
          </View>
        )}

        <Text style={[styles.name, compact && styles.nameCompact]} numberOfLines={2}>{product.name}</Text>

        <View style={styles.priceRow}>
          <Text style={[styles.price, compact && styles.priceCompact]}>{formatCurrency(product.price)}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const ACTION_HEIGHT = 32;
const ACTION_WIDTH = 72;

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: 'visible',
    marginHorizontal: spacing.sm,
    marginBottom: spacing['3xl'],
  },
  imageWrapper: {
    position: 'relative',
  },
  imageArea: {
    aspectRatio: 1,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productImage: {
    ...StyleSheet.absoluteFillObject,
  },
  placeholderIcon: {
    fontSize: 36,
    opacity: 0.5,
  },
  badgeOverlay: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.light.cobalt,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  badgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: 9,
    color: colors.light.raised,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionContainer: {
    position: 'absolute',
    bottom: -12,
    right: -6,
    zIndex: 2,
  },
  addButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.raised,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.light.cobalt,
    height: ACTION_HEIGHT,
    width: ACTION_WIDTH,
    ...shadows.sm,
  },
  addText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
    letterSpacing: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.sm,
    height: ACTION_HEIGHT,
    width: ACTION_WIDTH,
    paddingHorizontal: spacing.xs,
    ...shadows.sm,
  },
  stepButton: {
    width: 22,
    height: 22,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.raised,
    minWidth: 16,
    textAlign: 'center',
  },
  info: {
    paddingTop: spacing.lg,
    gap: 2,
  },
  unitBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.light.canvas,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 1,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.light.border,
    marginBottom: 2,
  },
  unitText: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.light.textSecondary,
  },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    color: colors.light.textPrimary,
    lineHeight: 19,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 4,
  },
  price: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.light.textPrimary,
  },
  nameCompact: {
    fontSize: 12,
    lineHeight: 16,
  },
  priceCompact: {
    fontSize: 11,
  },
});
