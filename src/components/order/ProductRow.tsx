import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Plus, Minus } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import type { VendorProduct } from '~/types/models';

type Props = {
  product: VendorProduct;
  quantity: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
};

export const ProductRow = React.memo(function ProductRow({ product, quantity, onAdd, onIncrement, onDecrement }: Props) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Reset scale whenever we return to quantity 0 (Add state)
  React.useEffect(() => {
    if (quantity === 0) {
      scale.value = 1;
    }
  }, [quantity, scale]);

  const handleAdd = useCallback(() => {
    scale.value = 0.85;
    scale.value = withSpring(1, { damping: 12, stiffness: 300 });
    onAdd();
  }, [onAdd, scale]);

  return (
    <View style={styles.row}>
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
          {product.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{product.badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.price}>
          {formatCurrency(product.price)}
          {product.unit ? ` / ${product.unit}` : ''}
        </Text>
        {product.description && (
          <Text style={styles.description} numberOfLines={1}>{product.description}</Text>
        )}
      </View>
      <View style={styles.actions}>
        {quantity === 0 ? (
          <Animated.View style={animatedStyle}>
            <Pressable style={styles.addButton} onPress={handleAdd} accessibilityRole="button" accessibilityLabel={`Add ${product.name}`}>
              <Text style={styles.addText}>ADD</Text>
            </Pressable>
          </Animated.View>
        ) : (
          <View style={styles.stepper}>
            <Pressable style={styles.stepButton} onPress={onDecrement} accessibilityRole="button" accessibilityLabel="Decrease quantity">
              <Minus size={14} color={colors.light.raised} />
            </Pressable>
            <Text style={styles.qty}>{quantity}</Text>
            <Pressable style={styles.stepButton} onPress={onIncrement} accessibilityRole="button" accessibilityLabel="Increase quantity">
              <Plus size={14} color={colors.light.raised} />
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  info: {
    flex: 1,
    gap: 2,
    marginRight: spacing.md,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    flexShrink: 1,
  },
  badge: {
    backgroundColor: colors.light.cobaltWash,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 1,
    borderRadius: radii.sm,
  },
  badgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },
  price: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  description: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  actions: {
    alignItems: 'center',
  },
  addButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.light.cobalt,
    height: 36,
    width: 100,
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
    borderRadius: radii.md,
    height: 36,
    width: 100,
    paddingHorizontal: spacing.sm,
  },
  stepButton: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.raised,
    minWidth: 20,
    textAlign: 'center',
  },
});
