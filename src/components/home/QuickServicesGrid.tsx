import { View, Text, Pressable, StyleSheet } from 'react-native';
import {
  ShoppingCart, Milk, Carrot, Flower2, Fish, CakeSlice, Candy, Pill,
  Package,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Kirana': ShoppingCart,
  'Dairy': Milk,
  'Fruits & Vegetables': Carrot,
  'Flowers': Flower2,
  'Meat & Fish': Fish,
  'Bakery': CakeSlice,
  'Sweet Shop': Candy,
  'Pharmacy': Pill,
  'Other': Package,
};

const MAX_ITEMS = 4;

type QuickServicesGridProps = {
  categories: string[];
  onSelectCategory: (category: string) => void;
  onSeeAll: () => void;
};

export function QuickServicesGrid({
  categories,
  onSelectCategory,
  onSeeAll,
}: QuickServicesGridProps) {
  const displayCategories = categories.slice(0, MAX_ITEMS);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Quick Order</Text>
        <Pressable
          onPress={onSeeAll}
          accessibilityRole="link"
          accessibilityLabel="See all vendors"
        >
          <Text style={styles.seeAll}>See All</Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        {displayCategories.map((category) => {
          const Icon = CATEGORY_ICONS[category] ?? Package;
          return (
            <Pressable
              key={category}
              style={({ pressed }) => [styles.gridItem, pressed && styles.pressed]}
              onPress={() => onSelectCategory(category)}
              accessibilityRole="button"
              accessibilityLabel={category}
            >
              <View style={styles.iconCircle}>
                <Icon size={24} color={colors.light.cobalt} />
              </View>
              <Text style={styles.label} numberOfLines={1}>
                {category}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing['2xl'],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing['3xl'],
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  seeAll: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing['3xl'],
  },
  gridItem: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  pressed: {
    opacity: 0.6,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    textAlign: 'center',
    maxWidth: 72,
  },
});
