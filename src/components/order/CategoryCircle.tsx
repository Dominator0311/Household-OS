import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

type Category = {
  key: string;
  label: string;
  emoji: string;
};

const CATEGORIES: Category[] = [
  { key: 'all', label: 'All', emoji: '🛒' },
  { key: 'Kirana', label: 'Kirana', emoji: '🛍️' },
  { key: 'Dairy', label: 'Dairy', emoji: '🥛' },
  { key: 'Fruits & Vegetables', label: 'Fruits', emoji: '🍎' },
  { key: 'Flowers', label: 'Flowers', emoji: '💐' },
  { key: 'Meat & Fish', label: 'Meat', emoji: '🐟' },
  { key: 'Bakery', label: 'Bakery', emoji: '🍞' },
  { key: 'Sweet Shop', label: 'Sweets', emoji: '🍬' },
  { key: 'Other', label: 'Other', emoji: '📦' },
];

type Props = {
  activeKey: string;
  onSelect: (key: string) => void;
};

export function CategoryCircles({ activeKey, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {CATEGORIES.map((cat) => {
        const isActive = cat.key === activeKey;
        return (
          <Pressable
            key={cat.key}
            onPress={() => onSelect(cat.key)}
            style={styles.item}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={cat.label}
          >
            <View style={[styles.circle, isActive && styles.circleActive]}>
              <Text style={styles.emoji}>{cat.emoji}</Text>
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>
              {cat.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export { CATEGORIES };

const CIRCLE_SIZE = 60;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  item: {
    alignItems: 'center',
    gap: spacing.xs,
    width: CIRCLE_SIZE + 8,
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    backgroundColor: colors.light.raised,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.light.border,
  },
  circleActive: {
    borderColor: colors.light.cobalt,
    backgroundColor: colors.light.cobaltWash,
  },
  emoji: {
    fontSize: 26,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textSecondary,
    textAlign: 'center',
  },
  labelActive: {
    fontFamily: fontFamily.semibold,
    color: colors.light.cobalt,
  },
});
