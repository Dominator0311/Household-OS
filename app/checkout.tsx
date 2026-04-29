import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { ArrowLeft, Clock, Minus, Plus, MapPin, ChevronDown, ChevronRight, Share2, WifiOff, AlertCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { PillButton } from '~/components/ui';
import { useCartStore } from '~/stores/useCartStore';
import { usePlaceOrder } from '~/hooks/useOrders';
import { useVendorProducts } from '~/hooks/useVendors';
import { useAuth } from '~/hooks/useAuth';
import { formatCurrency } from '~/utils/currency';
import { buildProductMap, buildQuantityMap, productToCartItem } from '~/utils/products';
import { ProductCard, ProductThumbnail, PriceUpdateDialog } from '~/components/order';
import { showSuccess, showError } from '~/utils/toast';
import type { VendorProduct } from '~/types/models';
import { fetchProductPriceSnapshot } from '~/services/vendors';
import { diffCartAgainstSnapshot, hasDrift, type CartPriceDiff } from '~/utils/cartPriceDiff';
import { classifyError } from '~/lib/networkErrors';
import { addBreadcrumb } from '~/lib/observability';

import * as Haptics from 'expo-haptics';

export default function CheckoutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeHousehold } = useAuth();

  const vendorName = useCartStore((s) => s.vendorName);
  const vendorId = useCartStore((s) => s.vendorId);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clearCart = useCartStore((s) => s.clearCart);
  const ensureIdempotencyKey = useCartStore((s) => s.ensureIdempotencyKey);
  const applyDiff = useCartStore((s) => s.applyDiff);

  const placeOrder = usePlaceOrder();
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [pendingDiff, setPendingDiff] = useState<CartPriceDiff | null>(null);
  const [validating, setValidating] = useState(false);
  // Last failure surfaced to the user, classified so the UI can decide
  // between a "Retry" affordance (network) and a support hint (server).
  // Notice that we deliberately do NOT gate the Place Order button on a
  // NetInfo "is online" reading. NetInfo is a soft hint that can lie in
  // both directions (simulator cold start, captive portal). The
  // authoritative answer to "can the user place an order right now?" is
  // the request itself — if it fails, the inline retry panel below
  // surfaces the failure with a Retry button. The idempotency key + RPC
  // FOR UPDATE dedup means a successful retry never produces a duplicate.
  const lastError = placeOrder.error;
  const lastErrorKind = lastError ? classifyError(lastError) : null;

  const total = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [items],
  );
  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items],
  );

  // Fetch vendor products for "You might also like" suggestions
  const { data: allProducts = [] } = useVendorProducts(vendorId ?? undefined);
  const cartProductIds = useMemo(
    () => new Set(items.map((i) => i.productId)),
    [items]
  );
  const suggestions = useMemo(
    () => (allProducts as VendorProduct[])
      .filter((p) => !cartProductIds.has(p.id))
      .slice(0, 3),
    [allProducts, cartProductIds]
  );

  const productMap = useMemo(
    () => buildProductMap(allProducts as VendorProduct[]),
    [allProducts],
  );

  const quantityMap = useMemo(() => buildQuantityMap(items), [items]);

  const handleSuggestionAdd = useCallback((product: VendorProduct) => {
    if (!vendorId || !vendorName || !activeHousehold?.id) return;
    addItem(activeHousehold.id, vendorId, vendorName, productToCartItem(product));
  }, [vendorId, vendorName, activeHousehold?.id, addItem]);

  const submitPlaceOrder = useCallback(() => {
    if (!vendorId || !activeHousehold?.id) return;
    // Read-or-create the cart-bound idempotency key. The key persists across
    // app restarts via MMKV; retries reuse it so the RPC's FOR UPDATE dedup
    // catches duplicates. clearCart() invalidates the key for the next cart.
    const idempotencyKey = ensureIdempotencyKey();
    // Snapshot items at submit time so price updates applied just before
    // this call are guaranteed to be in the payload (Zustand state updates
    // are synchronous, but reading via the closure variable would not be).
    const currentItems = useCartStore.getState().items;

    placeOrder.mutate(
      {
        vendorId,
        householdId: activeHousehold.id,
        idempotencyKey,
        deliveryNotes: deliveryNotes.trim() || null,
        items: currentItems.map((item) => ({
          product_id: item.productId,
          name: item.name,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          unit: item.unit,
        })),
      },
      {
        onSuccess: () => {
          clearCart();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          showSuccess('Order placed successfully');
          router.back();
        },
        onError: (error) => {
          // Network errors render inline (with a Retry button) — no toast
          // because the persistent panel is more discoverable. Server errors
          // get a toast because they may be transient or actionable.
          if (classifyError(error) !== 'network') {
            showError(error.message || 'Something went wrong. Please try again.');
          }
        },
      }
    );
  }, [vendorId, activeHousehold?.id, deliveryNotes, placeOrder, clearCart, router, ensureIdempotencyKey]);

  const handlePlaceOrder = useCallback(async () => {
    if (placeOrder.isPending || validating) return;
    if (!vendorId || !activeHousehold?.id || items.length === 0) return;

    // Pre-flight: fetch authoritative prices from the server and diff against
    // the cart. This is purely a UX preview — the place-order RPC validates
    // prices server-side and remains the security boundary. Doing the check
    // at submit time (not on mount) closes the TOCTOU window where a vendor
    // could change a price while the user sits on the checkout screen.
    setValidating(true);
    try {
      const snapshot = await fetchProductPriceSnapshot(items.map((i) => i.productId));
      const diff = diffCartAgainstSnapshot(items, snapshot);
      if (hasDrift(diff)) {
        setPendingDiff(diff);
        return;
      }
    } catch (error) {
      // Pre-flight failed (likely network). Fall through to the RPC; the
      // RPC will surface a proper error and the network UX will present
      // a Retry. We deliberately do not block the user here.
      addBreadcrumb({
        category: 'checkout',
        message: 'Pre-flight price check failed; proceeding to RPC',
        level: 'warning',
        data: { error: error instanceof Error ? error.message : String(error) },
      });
    } finally {
      setValidating(false);
    }

    submitPlaceOrder();
  }, [vendorId, activeHousehold?.id, items, placeOrder.isPending, validating, submitPlaceOrder]);

  const handleAcceptPriceUpdates = useCallback(() => {
    if (!pendingDiff) return;
    // Single atomic store mutation: applies price updates AND removes
    // unavailable items in one set() call. Replaces the previous orchestration
    // (applyPriceUpdates + N × removeItem + read-fresh-state) which was the
    // architectural smell flagged by audit finding R2.
    applyDiff(pendingDiff);
    setPendingDiff(null);

    // applyDiff clears the cart entirely if every item was unavailable.
    // Re-read the latest state to decide whether we still have a cart to submit.
    const remaining = useCartStore.getState().items;
    if (remaining.length === 0) {
      showError('All items in your cart are no longer available.');
      router.back();
      return;
    }
    submitPlaceOrder();
  }, [pendingDiff, applyDiff, router, submitPlaceOrder]);

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Go back">
            <ArrowLeft size={22} color={colors.light.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Your cart is empty</Text>
          <PillButton title="Browse Vendors" variant="secondary" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Go back">
            <ArrowLeft size={22} color={colors.light.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Checkout</Text>
          <Pressable style={styles.backButton} accessibilityRole="button" accessibilityLabel="Share">
            <Share2 size={20} color={colors.light.cobalt} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.flex1}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Delivery ETA card */}
          <View style={styles.etaCard}>
            <View style={styles.etaIconContainer}>
              <Clock size={20} color={colors.light.cobalt} />
            </View>
            <View>
              <Text style={styles.etaTitle}>Delivery in 30 minutes</Text>
              <Text style={styles.etaSubtitle}>
                Shipment of {itemCount} item{itemCount !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>

          {/* Cart items */}
          <View style={styles.section}>
            {items.map((item) => (
              <View key={item.productId} style={styles.itemCard}>
                <Pressable
                  style={styles.itemPressable}
                  onPress={() => router.push({
                    pathname: '/product-detail',
                    params: { productId: item.productId, vendorId: vendorId ?? '', from: 'checkout' },
                  })}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.name} details`}
                >
                  <View style={styles.itemImageArea}>
                    <ProductThumbnail
                      imageUrl={productMap.get(item.productId)?.image_url}
                      fallbackIcon={productMap.get(item.productId)?.icon}
                      imageStyle={styles.itemImage}
                      placeholderStyle={styles.itemImagePlaceholder}
                    />
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                    {item.unit && (
                      <Text style={styles.itemUnit}>{item.unit}</Text>
                    )}
                    <Text style={styles.itemPrice}>{formatCurrency(item.unitPrice * item.quantity)}</Text>
                  </View>
                </Pressable>
                <View style={styles.itemActions}>
                  <View style={styles.stepper}>
                    <Pressable
                      style={styles.stepButton}
                      onPress={() => updateQuantity(item.productId, item.quantity - 1)}
                      accessibilityRole="button"
                      accessibilityLabel="Decrease quantity"
                    >
                      <Minus size={14} color={colors.light.cobalt} />
                    </Pressable>
                    <Text style={styles.qty}>{item.quantity}</Text>
                    <Pressable
                      style={styles.stepButton}
                      onPress={() => updateQuantity(item.productId, item.quantity + 1)}
                      accessibilityRole="button"
                      accessibilityLabel="Increase quantity"
                    >
                      <Plus size={14} color={colors.light.cobalt} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* You might also like — 3-column grid */}
          {suggestions.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>You might also like</Text>
              <View style={styles.suggestionsGrid}>
                {suggestions.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    compact
                    quantity={quantityMap.get(product.id) ?? 0}
                    onAdd={() => handleSuggestionAdd(product)}
                    onIncrement={() => updateQuantity(product.id, (quantityMap.get(product.id) ?? 0) + 1)}
                    onDecrement={() => updateQuantity(product.id, (quantityMap.get(product.id) ?? 0) - 1)}
                    onPress={() => router.push({
                      pathname: '/product-detail',
                      params: { productId: product.id, vendorId: vendorId ?? '', from: 'checkout' },
                    })}
                  />
                ))}
                {suggestions.length % 3 !== 0 &&
                  Array.from({ length: 3 - (suggestions.length % 3) }).map((_, i) => (
                    <View key={`spacer-${i}`} style={styles.spacerCard} />
                  ))}
              </View>
              <Pressable
                style={styles.seeAllButton}
                onPress={() => {
                  if (vendorId) router.replace(`/store/${vendorId}`);
                  else router.back();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.seeAllText}>See all products</Text>
                <ChevronRight size={16} color={colors.light.cobalt} />
              </Pressable>
            </View>
          )}

          {/* Bill breakdown */}
          <View style={styles.billCard}>
            <Text style={styles.billTitle}>Bill Details</Text>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Item total</Text>
              <Text style={styles.billValue}>{formatCurrency(total)}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Delivery charge</Text>
              <Text style={styles.billFree}>FREE</Text>
            </View>
            <View style={styles.billDivider} />
            <View style={styles.billRow}>
              <Text style={styles.billTotalLabel}>Grand Total</Text>
              <Text style={styles.billTotalValue}>{formatCurrency(total)}</Text>
            </View>
          </View>

          {/* Delivery notes — below bill */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Delivery Instructions</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Any special instructions..."
              placeholderTextColor={colors.light.textMuted}
              value={deliveryNotes}
              onChangeText={setDeliveryNotes}
              multiline
              numberOfLines={3}
              maxLength={500}
              textAlignVertical="top"
            />
          </View>

          {/* Spacer for bottom bar */}
          <View style={{ height: 140 }} />
        </ScrollView>

        {/* Inline retry / error panel — sits above the bottom bar */}
        {lastErrorKind === 'network' && !placeOrder.isPending && (
          <View style={[styles.errorPanel, { bottom: 140 + insets.bottom }]}>
            <WifiOff size={16} color={colors.light.textPrimary} />
            <Text style={styles.errorText}>
              Couldn't reach the server. Check your connection and try again.
            </Text>
            <Pressable
              onPress={handlePlaceOrder}
              style={styles.errorRetry}
              accessibilityRole="button"
              accessibilityLabel="Retry place order"
            >
              <Text style={styles.errorRetryText}>Retry</Text>
            </Pressable>
          </View>
        )}
        {lastErrorKind && lastErrorKind !== 'network' && !placeOrder.isPending && (
          <View style={[styles.errorPanel, { bottom: 140 + insets.bottom }]}>
            <AlertCircle size={16} color="#B23B3B" />
            <Text style={styles.errorText} numberOfLines={2}>
              {lastError?.message ?? 'Something went wrong.'}
            </Text>
          </View>
        )}

        {/* Fixed bottom: address + payment + place order */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 8) - 4 }]}>
          <BlurView intensity={40} tint="systemChromeMaterial" style={StyleSheet.absoluteFill} />
          {/* Delivery address row */}
          <View style={styles.bottomAddressRow}>
            <MapPin size={16} color={colors.light.textSecondary} />
            <View style={styles.bottomAddressInfo}>
              <Text style={styles.bottomAddressLabel}>Delivering to Home</Text>
              <Text style={styles.bottomAddressText} numberOfLines={1}>
                {activeHousehold?.address ?? 'Add delivery address'}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Change address">
              <Text style={styles.bottomChangeText}>Change</Text>
            </Pressable>
          </View>

          {/* Payment + Place Order row */}
          <View style={styles.bottomActionRow}>
            <Pressable style={styles.paymentSection} accessibilityRole="button">
              <Text style={styles.paymentLabel}>PAY USING</Text>
              <View style={styles.paymentMethodRow}>
                <Text style={styles.paymentMethod}>Cash on Delivery</Text>
                <ChevronDown size={14} color={colors.light.textPrimary} />
              </View>
            </Pressable>

            <Pressable
              style={[
                styles.placeOrderButton,
                (placeOrder.isPending || validating) && styles.placeOrderDisabled,
              ]}
              onPress={handlePlaceOrder}
              disabled={placeOrder.isPending || validating}
              accessibilityRole="button"
              accessibilityLabel="Place order"
              accessibilityState={{ disabled: placeOrder.isPending || validating }}
            >
              <View style={styles.placeOrderContent}>
                <Text style={styles.placeOrderTotal}>{formatCurrency(total)}</Text>
                <Text style={styles.placeOrderTotalLabel}>TOTAL</Text>
              </View>
              <View style={styles.placeOrderRight}>
                <Text style={styles.placeOrderText}>Place Order</Text>
                <ChevronRight size={16} color={colors.light.raised} />
              </View>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <PriceUpdateDialog
        visible={pendingDiff !== null}
        diff={pendingDiff}
        onAccept={handleAcceptPriceUpdates}
        onCancel={() => setPendingDiff(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  flex1: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.light.raised,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  scrollContent: {
    paddingTop: spacing.md,
  },

  // Delivery ETA card
  etaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    ...shadows.sm,
  },
  etaIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  etaSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },

  // Sections
  section: {
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: spacing.md,
  },

  // Cart items
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  itemPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
  },
  itemImageArea: {
    width: 56,
    height: 56,
    borderRadius: radii.sm,
    backgroundColor: colors.light.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  itemImage: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radii.sm,
  },
  itemImagePlaceholder: {
    fontSize: 24,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  itemUnit: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  itemPrice: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.light.textPrimary,
  },
  itemActions: {
    alignItems: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1.5,
    borderColor: colors.light.cobalt,
    borderRadius: radii.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  stepButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
    minWidth: 16,
    textAlign: 'center',
  },

  suggestionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  spacerCard: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  // Delivery notes
  notesInput: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.light.border,
    padding: spacing.md,
    minHeight: 80,
  },

  // Bill breakdown
  billCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    ...shadows.sm,
  },
  billTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: spacing.md,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  billLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  billValue: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
  },
  billFree: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  billDivider: {
    height: 1,
    backgroundColor: colors.light.border,
    marginVertical: spacing.sm,
  },
  billTotalLabel: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  billTotalValue: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },

  // See all products button
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: -spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.light.border,
    backgroundColor: colors.light.raised,
  },
  seeAllText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
  },
  bottomAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  bottomAddressInfo: {
    flex: 1,
  },
  bottomAddressLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.textPrimary,
  },
  bottomAddressText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  bottomChangeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  bottomActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  paymentSection: {
    flex: 1,
    gap: 2,
  },
  paymentLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    letterSpacing: 0.5,
  },
  paymentMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  paymentMethod: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.textPrimary,
  },
  placeOrderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flex: 1.2,
  },
  placeOrderDisabled: {
    opacity: 0.6,
  },
  placeOrderContent: {
    alignItems: 'center',
  },
  placeOrderTotal: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.raised,
  },
  placeOrderTotalLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 9,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
  },
  placeOrderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  placeOrderText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.raised,
  },

  // Inline error / retry panel
  errorPanel: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#FCEBC8',
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    ...shadows.sm,
  },
  errorText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textPrimary,
  },
  errorRetry: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobalt,
  },
  errorRetryText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.raised,
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  emptyText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textMuted,
  },
});
