import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, Heart, Search, Share2, Clock, Minus, Plus, ChevronRight } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { colors, spacing, radii, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import { buildRecentThumbnails, buildQuantityMap, productToCartItem, CATEGORY_COLORS, DEFAULT_PRODUCT_COLOR } from '~/utils/products';
import type { ProductDetailOrigin } from '~/types/navigation';
import { CartBar, ProductCard } from '~/components/order';
import { useVendor, useVendorProducts } from '~/hooks/useVendors';
import { useCartStore } from '~/stores/useCartStore';
import { useAuth } from '~/hooks/useAuth';
import { usePullToDismiss } from '~/hooks/usePullToDismiss';
import type { VendorProduct } from '~/types/models';

export default function ProductDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { panGesture, scrollViewGesture, scrollHandler, contentAnimatedStyle, backdropAnimatedStyle } = usePullToDismiss();
  const heroHeight = screenWidth;
  const { productId, vendorId, from } = useLocalSearchParams<{
    productId: string;
    vendorId: string;
    from?: ProductDetailOrigin;
  }>();

  // --- Product swap animation (fade in on product change) ---
  const swapOpacity = useSharedValue(1);
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    cancelAnimation(swapOpacity);
    swapOpacity.value = 0;
    swapOpacity.value = withTiming(1, { duration: 250 });
  }, [productId]);

  const swapAnimatedStyle = useAnimatedStyle(() => ({
    opacity: swapOpacity.value,
  }));

  const handleRelatedPress = useCallback((rpId: string) => {
    router.setParams({ productId: rpId, vendorId: vendorId ?? '' });
  }, [router, vendorId]);
  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: vendor } = useVendor(vendorId);
  const { data: allProducts = [] } = useVendorProducts(vendorId);

  const product = useMemo(
    () => (allProducts as VendorProduct[]).find((p) => p.id === productId),
    [allProducts, productId]
  );

  // Related products from same category (excluding current)
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return (allProducts as VendorProduct[])
      .filter((p) => p.id !== productId && p.category === product.category)
      .slice(0, 8);
  }, [allProducts, product, productId]);

  // Cart state
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clearCart = useCartStore((s) => s.clearCart);

  const quantity = useMemo(
    () => cartItems.find((i) => i.productId === productId)?.quantity ?? 0,
    [cartItems, productId]
  );

  const cartItemCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems]
  );
  const recentThumbnails = useMemo(
    () => buildRecentThumbnails(cartItems),
    [cartItems],
  );

  const quantityMap = useMemo(() => buildQuantityMap(cartItems), [cartItems]);

  const handleAddRelated = useCallback((rp: VendorProduct) => {
    if (!vendor || !vendorId || !householdId) return;
    addItem(householdId, vendorId, vendor.name, productToCartItem(rp));
  }, [vendor, vendorId, householdId, addItem]);

  const [showDetails, setShowDetails] = useState(false);

  const handleAdd = useCallback(() => {
    if (!vendor || !vendorId || !householdId || !product) return;

    const cartItem = productToCartItem(product);
    const added = addItem(householdId, vendorId, vendor.name, cartItem);

    if (!added) {
      Alert.alert(
        'Switch vendor?',
        `You have items from ${useCartStore.getState().vendorName}. Clear cart and switch?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear & Switch',
            style: 'destructive',
            onPress: () => {
              clearCart();
              addItem(householdId, vendorId, vendor.name, cartItem);
            },
          },
        ]
      );
    }
  }, [vendor, vendorId, householdId, product, addItem, clearCart]);

  const handleIncrement = useCallback(() => {
    if (!productId) return;
    updateQuantity(productId, quantity + 1);
  }, [productId, quantity, updateQuantity]);

  const handleDecrement = useCallback(() => {
    if (!productId) return;
    updateQuantity(productId, quantity - 1);
  }, [productId, quantity, updateQuantity]);

  if (!product) {
    return (
      <View style={[styles.container, { backgroundColor: colors.light.canvas }]}>
        <View style={[styles.centerContent, { paddingTop: insets.top }]}>
          <Text style={styles.emptyText}>Product not found</Text>
          <Pressable onPress={() => router.dismiss()}>
            <Text style={styles.linkText}>Go back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const placeholderColor = CATEGORY_COLORS[product.category ?? 'General'] ?? DEFAULT_PRODUCT_COLOR;

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.backdropOverlay, backdropAnimatedStyle]} />
        <Animated.View style={[styles.container, contentAnimatedStyle]}>
        <GestureDetector gesture={scrollViewGesture}>
          <Animated.ScrollView
            style={styles.flex1}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
          >
        <Animated.View style={swapAnimatedStyle}>
        {/* Hero image area */}
        <View style={[styles.heroArea, { height: heroHeight, backgroundColor: placeholderColor }]}>
          {/* Top action bar */}
          <View style={[styles.heroActions, { top: insets.top + spacing.sm }]}>
            <Pressable
              style={styles.heroActionButton}
              onPress={() => router.dismiss()}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <ChevronDown size={24} color={colors.light.textPrimary} />
            </Pressable>
            <View style={styles.heroActionsRight}>
              <Pressable style={styles.heroActionButton} accessibilityRole="button" accessibilityLabel="Favourite">
                <Heart size={20} color={colors.light.textPrimary} />
              </Pressable>
              <Pressable style={styles.heroActionButton} accessibilityRole="button" accessibilityLabel="Search">
                <Search size={20} color={colors.light.textPrimary} />
              </Pressable>
              <Pressable style={styles.heroActionButton} accessibilityRole="button" accessibilityLabel="Share">
                <Share2 size={20} color={colors.light.textPrimary} />
              </Pressable>
            </View>
          </View>

          {/* Product image or placeholder */}
          {product.image_url ? (
            <Image
              source={{ uri: product.image_url }}
              style={styles.heroImage}
              contentFit="cover"
            />
          ) : (
            <Text style={styles.heroEmoji}>{product.icon ?? '📦'}</Text>
          )}

          {/* Image dots indicator (placeholder for gallery) */}
          <View style={styles.dotsRow}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </View>

        {/* Delivery time badge */}
        {vendor?.eta && (
          <View style={styles.etaBadge}>
            <Clock size={12} color={colors.light.cobalt} />
            <Text style={styles.etaBadgeText}>{vendor.eta}</Text>
          </View>
        )}

        {/* Product info */}
        <View style={styles.productInfo}>
          <Text style={styles.productName}>{product.name}</Text>
          {product.unit && (
            <Text style={styles.productUnit}>{product.unit}</Text>
          )}
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatCurrency(product.price)}</Text>
          </View>
        </View>

        {/* View product details */}
        {product.description && (
          <Pressable
            style={styles.detailsToggle}
            onPress={() => setShowDetails(!showDetails)}
            accessibilityRole="button"
          >
            <Text style={styles.detailsToggleText}>
              {showDetails ? 'Hide details' : 'View product details'}
            </Text>
            <ChevronDown
              size={16}
              color={colors.light.cobalt}
              style={showDetails ? { transform: [{ rotate: '180deg' }] } : undefined}
            />
          </Pressable>
        )}
        {showDetails && product.description && (
          <View style={styles.detailsContent}>
            <Text style={styles.detailsText}>{product.description}</Text>
          </View>
        )}

        {/* Vendor info row */}
        {vendor && (
          <Pressable style={styles.vendorRow} accessibilityRole="button">
            <View style={styles.vendorIconCircle}>
              <Text style={styles.vendorInitial}>
                {vendor.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.vendorInfo}>
              <Text style={styles.vendorName}>{vendor.name}</Text>
              <Text style={styles.vendorSubtext}>Explore all products</Text>
            </View>
            <ChevronRight size={18} color={colors.light.textMuted} />
          </Pressable>
        )}

        {/* Top products in this category */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.relatedTitle}>Top products in this category</Text>
            <View style={styles.relatedGrid}>
              {relatedProducts.map((rp) => (
                <ProductCard
                  key={rp.id}
                  product={rp}
                  compact
                  quantity={quantityMap.get(rp.id) ?? 0}
                  onAdd={() => handleAddRelated(rp)}
                  onIncrement={() => updateQuantity(rp.id, (quantityMap.get(rp.id) ?? 0) + 1)}
                  onDecrement={() => updateQuantity(rp.id, (quantityMap.get(rp.id) ?? 0) - 1)}
                  onPress={() => handleRelatedPress(rp.id)}
                />
              ))}
              {relatedProducts.length % 3 !== 0 &&
                Array.from({ length: 3 - (relatedProducts.length % 3) }).map((_, i) => (
                  <View key={`spacer-${i}`} style={styles.spacerCard} />
                ))}
            </View>
          </View>
        )}
        </Animated.View>
          </Animated.ScrollView>
        </GestureDetector>

        {/* Bottom zone: in-flow container for cart pill + action bar */}
      <View style={styles.bottomZone} pointerEvents="box-none">
        {/* Cart pill: absolute, anchored above this container via bottom: '100%' */}
        <View style={styles.cartBarSlot} pointerEvents="box-none">
          <CartBar
            inline
            itemCount={cartItemCount}
            recentThumbnails={recentThumbnails}
            onPress={() => from === 'checkout' ? router.back() : router.replace('/checkout')}
          />
        </View>

        {/* Action bar: frosted glass, in-flow */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 8) - 4 }]}>
          {/* Glass layers — same pattern as FloatingTabBar */}
          <BlurView intensity={40} tint="systemChromeMaterial" style={StyleSheet.absoluteFill} />
        <View style={styles.bottomPrice}>
          <Text style={styles.bottomPriceText}>{formatCurrency(product.price)}</Text>
          {product.unit && (
            <Text style={styles.bottomUnitText}>{product.unit}</Text>
          )}
        </View>

        {quantity === 0 ? (
          <Pressable
            style={styles.addToCartButton}
            onPress={handleAdd}
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to cart`}
          >
            <Text style={styles.addToCartText}>Add to cart</Text>
          </Pressable>
        ) : (
          <View style={styles.bottomStepper}>
            <Pressable
              style={styles.bottomStepButton}
              onPress={handleDecrement}
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
            >
              <Minus size={18} color={colors.light.raised} />
            </Pressable>
            <Text style={styles.bottomQty}>{quantity}</Text>
            <Pressable
              style={styles.bottomStepButton}
              onPress={handleIncrement}
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
            >
              <Plus size={18} color={colors.light.raised} />
            </Pressable>
          </View>
        )}
        </View>
      </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}


const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  backdropOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  container: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    // Clearance for the absolute-positioned bottomZone + cart pill
    paddingBottom: 150,
    backgroundColor: colors.light.canvas,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  emptyText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textMuted,
  },
  linkText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },

  // Hero
  heroArea: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroActions: {
    position: 'absolute',
    top: 0,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  heroActionsRight: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  heroActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
  },
  heroEmoji: {
    fontSize: 80,
    opacity: 0.6,
  },
  dotsRow: {
    position: 'absolute',
    bottom: spacing.md,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  dotActive: {
    backgroundColor: colors.light.textPrimary,
  },

  // ETA badge
  etaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    marginLeft: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: colors.light.cobaltWash,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  etaBadgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },

  // Product info
  productInfo: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  productName: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h2,
    color: colors.light.textPrimary,
  },
  productUnit: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  price: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },

  // Details toggle
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  detailsToggleText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  detailsContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  detailsText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    lineHeight: 20,
  },

  // Vendor row
  vendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.light.border,
    gap: spacing.md,
  },
  vendorIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vendorInitial: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  vendorInfo: {
    flex: 1,
  },
  vendorName: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  vendorSubtext: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },

  // Related products
  relatedSection: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  relatedTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
    marginBottom: spacing.md,
  },
  relatedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  spacerCard: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },

  // Bottom zone: absolute so content scrolls behind (enables blur)
  bottomZone: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  // Cart pill slot: absolute, sits above the bottom zone
  cartBarSlot: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    right: 0,
    zIndex: 20,
  },
  // Action bar — in-flow within bottom zone
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    overflow: 'hidden',
    gap: spacing.lg,
  },
  bottomPrice: {
    gap: 2,
  },
  bottomPriceText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  bottomUnitText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  addToCartButton: {
    flex: 1,
    maxWidth: 180,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
  },
  addToCartText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.raised,
  },
  bottomStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.light.cobalt,
    borderRadius: radii.md,
    width: 130,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  bottomStepButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomQty: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.raised,
    minWidth: 24,
    textAlign: 'center',
  },
});
