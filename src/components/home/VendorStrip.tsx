import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { ShoppingBag } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { PillButton } from '~/components/ui';
import type { Vendor } from '~/types/models';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type VendorStripProps = {
  vendors: Vendor[];
  onSelectVendor: (id: string) => void;
  onSeeAll: () => void;
};

function VendorCard({ vendor, onPress }: { vendor: Vendor; onPress: () => void }) {
  const initial = vendor.name.charAt(0).toUpperCase();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 200 });
  };

  return (
    <AnimatedPressable
      style={[styles.card, animatedStyle]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={vendor.name}
    >
      <View style={styles.initialCircle}>
        <Text style={styles.initialText}>{initial}</Text>
      </View>
      <Text style={styles.vendorName} numberOfLines={1}>{vendor.name}</Text>
      <Text style={styles.vendorCategory} numberOfLines={1}>{vendor.category}</Text>
      {vendor.eta ? (
        <Text style={styles.vendorEta} numberOfLines={1}>{vendor.eta}</Text>
      ) : null}
    </AnimatedPressable>
  );
}

function EmptyState({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.emptyCard}>
      <ShoppingBag size={32} color={colors.light.cobalt} />
      <Text style={styles.emptyTitle}>Place your first order</Text>
      <Text style={styles.emptySubtitle}>Browse vendors and get started</Text>
      <PillButton
        title="Browse Vendors"
        variant="primary"
        size="sm"
        onPress={onPress}
      />
    </View>
  );
}

export const VendorStrip = React.memo(function VendorStrip({
  vendors,
  onSelectVendor,
  onSeeAll,
}: VendorStripProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Vendors</Text>
        <Pressable
          onPress={onSeeAll}
          accessibilityRole="link"
          accessibilityLabel="See all vendors"
        >
          <Text style={styles.seeAll}>See All</Text>
        </Pressable>
      </View>

      {vendors.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyState onPress={onSeeAll} />
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {vendors.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              onPress={() => onSelectVendor(vendor.id)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
});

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
  scrollContent: {
    paddingHorizontal: spacing['3xl'],
    gap: spacing.lg,
  },
  card: {
    width: 130,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  initialCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  initialText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  vendorName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  vendorCategory: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: 2,
  },
  vendorEta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  emptyContainer: {
    paddingHorizontal: spacing['3xl'],
  },
  emptyCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing['2xl'],
    alignItems: 'center',
    gap: spacing.sm,
    ...shadows.md,
  },
  emptyTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  emptySubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.sm,
  },
});
