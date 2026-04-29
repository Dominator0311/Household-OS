import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { StatusPill, PillButton } from '~/components/ui';
import { formatCurrency } from '~/utils/currency';
import { formatDate, formatTime } from '~/utils/date';
import type { Order, OrderItem } from '~/types/models';

type OrderWithItems = Order & { order_items: OrderItem[] };

type Props = {
  order: OrderWithItems;
  onCancel: () => void;
  cancelLoading?: boolean;
};

export function OrderDetail({ order, onCancel, cancelLoading = false }: Props) {
  const statusLabel = order.status.replace(/_/g, ' ');
  const canCancel = order.status === 'submitted';
  const isStale =
    order.status === 'submitted' &&
    Date.now() - new Date(order.placed_at).getTime() > 24 * 60 * 60 * 1000;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.vendorName}>{order.vendor_name}</Text>
        <StatusPill label={statusLabel} variant={order.status} size="md" />
      </View>

      <Text style={styles.dateText}>
        {formatDate(order.placed_at)} at {formatTime(order.placed_at)}
      </Text>

      {isStale && (
        <View style={styles.staleRow}>
          <AlertTriangle size={14} color={colors.light.danger} />
          <Text style={styles.staleText}>Vendor hasn't responded in 24h</Text>
        </View>
      )}

      <View style={styles.divider} />

      <Text style={styles.sectionTitle}>Items</Text>
      {order.order_items?.map((item) => (
        <View key={item.id} style={styles.itemRow}>
          <Text style={styles.itemName} numberOfLines={1}>
            {item.quantity}x {item.name}
          </Text>
          <Text style={styles.itemPrice}>
            {formatCurrency(item.unit_price * item.quantity)}
          </Text>
        </View>
      ))}

      <View style={styles.divider} />

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValue}>
          {formatCurrency(order.total_amount ?? 0)}
        </Text>
      </View>

      {order.delivery_notes && (
        <>
          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>Delivery Notes</Text>
          <Text style={styles.notes}>{order.delivery_notes}</Text>
        </>
      )}

      {canCancel && (
        <PillButton
          title="Cancel Order"
          variant="secondary"
          onPress={onCancel}
          loading={cancelLoading}
          style={styles.cancelButton}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vendorName: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  dateText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  staleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.light.dangerWash,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
  },
  staleText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.danger,
  },
  divider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  itemName: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  itemPrice: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  totalValue: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  notes: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textSecondary,
  },
  cancelButton: {
    marginTop: spacing.lg,
  },
});
