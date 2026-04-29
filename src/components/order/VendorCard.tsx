import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Star, Clock, ShoppingBag } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import type { Vendor } from '~/types/models';

/** Category-specific gradient colors for placeholder hero when no image_url */
const CATEGORY_GRADIENTS: Record<string, { bg: string; text: string; emoji: string }> = {
  Kirana: { bg: '#E8DFD4', text: '#6B5B47', emoji: '🛍️' },
  Dairy: { bg: '#E0EDE8', text: '#3D6B55', emoji: '🥛' },
  'Fruits & Vegetables': { bg: '#E5EDDF', text: '#4A6B3D', emoji: '🍎' },
  Flowers: { bg: '#F0E4E8', text: '#8B4D5E', emoji: '💐' },
  'Meat & Fish': { bg: '#EDE0D8', text: '#7A4F3A', emoji: '🐟' },
  Bakery: { bg: '#F0E8DC', text: '#7A6340', emoji: '🍞' },
  'Sweet Shop': { bg: '#F2E6D8', text: '#8B6934', emoji: '🍬' },
  Other: { bg: '#E4E4E0', text: '#5A5A54', emoji: '📦' },
};

const DEFAULT_GRADIENT = { bg: '#E4E8E6', text: '#4A5450', emoji: '🏪' };

type Props = {
  vendor: Vendor;
  popularItems?: string[];
  onPress: () => void;
};

export function VendorCard({ vendor, popularItems, onPress }: Props) {
  const gradient = CATEGORY_GRADIENTS[vendor.category] ?? DEFAULT_GRADIENT;

  const minOrderText = vendor.minimum_order
    ? `Min \u20B9${String(vendor.minimum_order).replace(/[^\d.]/g, '')}`
    : null;

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${vendor.name}, ${vendor.category}${vendor.rating != null ? `, rated ${vendor.rating.toFixed(1)}` : ''}`}
    >
      {/* Hero image area */}
      <View style={[styles.heroArea, { backgroundColor: gradient.bg }]}>
        {vendor.image_url ? (
          <Image
            source={{ uri: vendor.image_url }}
            style={styles.heroImage}
            contentFit="cover"
          />
        ) : (
          <Text style={styles.heroEmoji}>{gradient.emoji}</Text>
        )}

        {/* Category + cuisine label overlay */}
        <View style={styles.categoryOverlay}>
          <Text style={[styles.categoryText, { color: gradient.text }]}>
            {vendor.category}
          </Text>
        </View>

        {/* ETA badge top-right */}
        {vendor.eta && (
          <View style={styles.etaBadge}>
            <Clock size={10} color={colors.light.raised} />
            <Text style={styles.etaText}>{vendor.eta}</Text>
          </View>
        )}
      </View>

      {/* Card body */}
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{vendor.name}</Text>
          {vendor.rating != null && (
            <View style={styles.ratingPill}>
              <Text style={styles.ratingText}>{vendor.rating.toFixed(1)}</Text>
              <Star size={10} color={colors.light.raised} fill={colors.light.raised} />
            </View>
          )}
        </View>

        {/* Meta row: min order */}
        <View style={styles.metaRow}>
          {minOrderText && (
            <View style={styles.metaItem}>
              <ShoppingBag size={11} color={colors.light.textMuted} />
              <Text style={styles.metaText}>{minOrderText}</Text>
            </View>
          )}
          {vendor.eta && (
            <Text style={styles.metaText}>{vendor.eta} delivery</Text>
          )}
        </View>

        {/* Popular items teaser */}
        {popularItems && popularItems.length > 0 && (
          <Text style={styles.popularText} numberOfLines={1}>
            {popularItems.slice(0, 4).join(', ')}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const HERO_HEIGHT = 160;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  heroArea: {
    height: HERO_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  heroEmoji: {
    fontSize: 56,
    opacity: 0.4,
  },
  categoryOverlay: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  categoryText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
  etaBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.light.cobalt,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  etaText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.raised,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    flex: 1,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.light.cobalt,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  ratingText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.label,
    color: colors.light.raised,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  popularText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginTop: 2,
  },
});
