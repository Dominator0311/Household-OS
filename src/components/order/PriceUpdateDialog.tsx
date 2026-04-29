import React, { useMemo } from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { PillButton } from '~/components/ui';
import { formatCurrency } from '~/utils/currency';
import type { CartPriceDiff } from '~/utils/cartPriceDiff';

type Props = {
  visible: boolean;
  diff: CartPriceDiff | null;
  onAccept: () => void;
  onCancel: () => void;
};

/**
 * Pre-flight checkout dialog. Surfaces vendor-side price/availability drift
 * before the place-order RPC rejects with "Price mismatch". Purely a UX
 * preview — the RPC remains the security boundary.
 *
 * The dialog is intentionally all-or-nothing on the user side: tap "Accept"
 * to apply every price update and remove every unavailable item, or "Cancel"
 * to back out and edit the cart manually. Per-row controls would add
 * complexity without proportional value for v1.
 */
export function PriceUpdateDialog({ visible, diff, onAccept, onCancel }: Props) {
  const summary = useMemo(() => {
    if (!diff) return { changedCount: 0, removedCount: 0, oldTotal: 0, newTotal: 0 };
    const changedCount = diff.priceChanged.length;
    const removedCount = diff.unavailable.length;
    const oldTotal =
      diff.unchanged.reduce((s, i) => s + i.unitPrice * i.quantity, 0) +
      diff.priceChanged.reduce((s, e) => s + e.item.unitPrice * e.item.quantity, 0) +
      diff.unavailable.reduce((s, e) => s + e.item.unitPrice * e.item.quantity, 0);
    const newTotal =
      diff.unchanged.reduce((s, i) => s + i.unitPrice * i.quantity, 0) +
      diff.priceChanged.reduce((s, e) => s + (e.livePrice ?? 0) * e.item.quantity, 0);
    return { changedCount, removedCount, oldTotal, newTotal };
  }, [diff]);

  if (!visible || !diff) return null;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Cart needs an update</Text>
          <Text style={styles.subtitle}>
            {summary.changedCount > 0 && summary.removedCount > 0
              ? 'Some prices changed and some items are no longer available.'
              : summary.changedCount > 0
                ? 'Some prices have changed since you added them.'
                : 'Some items are no longer available.'}
          </Text>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {diff.priceChanged.map((entry) => (
              <View key={`changed-${entry.item.productId}`} style={styles.row}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowName} numberOfLines={1}>{entry.item.name}</Text>
                  <Text style={styles.rowMeta}>Price updated</Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.oldPrice}>{formatCurrency(entry.item.unitPrice)}</Text>
                  <Text style={styles.newPrice}>{formatCurrency(entry.livePrice ?? 0)}</Text>
                </View>
              </View>
            ))}
            {diff.unavailable.map((entry) => (
              <View key={`unavail-${entry.item.productId}`} style={styles.row}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowName} numberOfLines={1}>{entry.item.name}</Text>
                  <Text style={[styles.rowMeta, styles.rowMetaDanger]}>No longer available</Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.removedTag}>Remove</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>New total</Text>
            <View style={styles.totalsValueCol}>
              {summary.oldTotal !== summary.newTotal && (
                <Text style={styles.totalsOld}>{formatCurrency(summary.oldTotal)}</Text>
              )}
              <Text style={styles.totalsNew}>{formatCurrency(summary.newTotal)}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable onPress={onCancel} style={styles.cancelButton} accessibilityRole="button">
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <View style={styles.acceptWrap}>
              <PillButton
                title={summary.newTotal > 0 ? 'Accept & continue' : 'Update cart'}
                onPress={onAccept}
                variant="primary"
                size="md"
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(27, 36, 48, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.lg,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.md,
  },
  list: {
    maxHeight: 280,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  rowLeft: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  rowName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  rowMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    marginTop: 2,
  },
  rowMetaDanger: {
    color: '#B23B3B',
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  oldPrice: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    textDecorationLine: 'line-through',
  },
  newPrice: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  removedTag: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: '#B23B3B',
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  totalsLabel: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  totalsValueCol: {
    alignItems: 'flex-end',
  },
  totalsOld: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    textDecorationLine: 'line-through',
  },
  totalsNew: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cancelButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  cancelText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  acceptWrap: {
    flex: 1,
  },
});
