import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Package } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { StatusPill } from '~/components/ui';
import { formatCurrency } from '~/utils/currency';
import { formatRelative } from '~/utils/date';
import type { Order, OrderItem } from '~/types/models';

type OrderWithItems = Order & { order_items: OrderItem[] };

type Props = {
  order: OrderWithItems;
  onPress: () => void;
};

const accentColorMap: Record<string, string> = {
  submitted: colors.light.warning,
  accepted: colors.light.info,
  out_for_delivery: colors.light.cobalt,
  delivered: colors.light.success,
  cancelled: colors.light.danger,
};

export function OrderCard({ order, onPress }: Props) {
  const itemCount = order.order_items?.length ?? 0;
  const total = order.total_amount ?? 0;
  const statusLabel = order.status.replace(/_/g, ' ');
  const accentColor = accentColorMap[order.status] ?? colors.light.textMuted;

  // Warn if submitted >24h with no vendor response
  const isStale =
    order.status === 'submitted' &&
    Date.now() - new Date(order.placed_at).getTime() > 24 * 60 * 60 * 1000;

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Order from ${order.vendor_name}, ${itemCount} item${itemCount !== 1 ? 's' : ''}, ${statusLabel}`}
    >
      {/* Status accent bar */}
      <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

      <View style={styles.iconCircle}>
        <Package size={20} color={colors.light.cobalt} />
      </View>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.vendorName} numberOfLines={1}>{order.vendor_name}</Text>
          <Text style={styles.time}>{formatRelative(order.placed_at)}</Text>
        </View>
        <Text style={styles.summary}>
          {itemCount} item{itemCount !== 1 ? 's' : ''} · {formatCurrency(total)}
        </Text>
        <View style={styles.bottomRow}>
          <StatusPill label={statusLabel} variant={order.status} />
          {isStale && (
            <Text style={styles.staleWarning}>Vendor hasn't responded</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    paddingLeft: spacing.lg + 3, // account for accent bar
    gap: spacing.md,
    overflow: 'hidden',
    ...shadows.md,
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: radii.lg,
    borderBottomLeftRadius: radii.lg,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vendorName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  time: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  summary: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  staleWarning: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.danger,
  },
});
