import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, FlatList, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, SlidersHorizontal, ArrowUpDown, Layers, DollarSign, Tag, ShoppingBag, ChevronDown } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { ProductCard, CartBar, CategorySidebar, SIDEBAR_WIDTH } from '~/components/order';
import { FilterBottomSheet, SortBottomSheet } from '~/components/store';
import { useVendor, useVendorProducts } from '~/hooks/useVendors';
import { useStoreFilters } from '~/hooks/useStoreFilters';
import type { FilterSection } from '~/hooks/useStoreFilters';
import { useCartStore } from '~/stores/useCartStore';
import { useAuth } from '~/hooks/useAuth';
import { buildRecentThumbnails, buildQuantityMap, productToCartItem } from '~/utils/products';
import type { VendorProduct } from '~/types/models';

/** Map product categories to emoji for sidebar */
const CATEGORY_EMOJI: Record<string, string> = {
  General: '🛒',
  Dairy: '🥛',
  'Fruits & Vegetables': '🍎',
  Vegetables: '🥬',
  Fruits: '🍎',
  Meat: '🥩',
  Fish: '🐟',
  Bakery: '🍞',
  Sweets: '🍬',
  Flowers: '💐',
  Beverages: '🥤',
  Snacks: '🍪',
  Spices: '🌶️',
  Grains: '🌾',
  Oil: '🫒',
  Cleaning: '🧹',
};

const FILTER_PILLS = [
  { key: 'filters', label: 'Filters', icon: SlidersHorizontal },
  { key: 'sort', label: 'Sort', icon: ArrowUpDown },
  { key: 'type', label: 'Type', icon: Layers },
  { key: 'price', label: 'Price', icon: DollarSign },
  { key: 'properties', label: 'Properties', icon: Tag },
];

type CategoryGroup = {
  key: string;
  label: string;
  emoji: string;
  count: number;
  products: VendorProduct[];
};

export default function StoreDetailScreen() {
  const { vendorId } = useLocalSearchParams<{ vendorId: string }>();
  const router = useRouter();
  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: vendor } = useVendor(vendorId);
  const { data: products = [], isLoading } = useVendorProducts(vendorId);

  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clearCart = useCartStore((s) => s.clearCart);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [filterSheetSection, setFilterSheetSection] = useState<FilterSection>('type');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  const {
    filterState, draftState, filteredAndSortedProducts,
    typeCounts, priceRangeCounts, propertyCounts,
    activeFilterCount, hasActiveSort,
    toggleDraftType, toggleDraftPriceRange, toggleDraftProperty,
    setSortBy, clearDraft, clearAll, applyDraft, resetDraft,
  } = useStoreFilters(products as VendorProduct[]);

  const itemCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const recentThumbnails = useMemo(
    () => buildRecentThumbnails(cartItems),
    [cartItems],
  );

  // Group products by category
  const categoryGroups: CategoryGroup[] = useMemo(() => {
    const grouped = new Map<string, VendorProduct[]>();
    for (const p of products as VendorProduct[]) {
      const cat = p.category || 'General';
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(p);
    }
    return Array.from(grouped.entries()).map(([key, prods]) => ({
      key,
      label: key,
      emoji: CATEGORY_EMOJI[key] ?? '📦',
      count: prods.length,
      products: prods,
    }));
  }, [products]);

  const sidebarCategories = useMemo(() => {
    const allCount = (products as VendorProduct[]).length;
    return [
      { key: 'all', label: 'All', emoji: '🛒', count: allCount },
      ...categoryGroups.map((g) => ({
        key: g.key,
        label: g.label,
        emoji: g.emoji,
        count: g.count,
      })),
    ];
  }, [categoryGroups, products]);

  const displayProducts = useMemo(() => {
    let result = filteredAndSortedProducts;
    if (activeCategory !== 'all') {
      result = result.filter((p) => (p.category || 'General') === activeCategory);
    }
    if (result.length % 2 !== 0 && result.length > 0) {
      return [...result, { ...result[0], id: '__spacer__' } as VendorProduct];
    }
    return result;
  }, [filteredAndSortedProducts, activeCategory]);

  const getPillLabel = useCallback((key: string): string => {
    const base = FILTER_PILLS.find((p) => p.key === key)?.label ?? key;
    if (key === 'filters' && activeFilterCount > 0) return `Filters (${activeFilterCount})`;
    if (key === 'type' && filterState.selectedTypes.length > 0) return `Type (${filterState.selectedTypes.length})`;
    if (key === 'price' && filterState.selectedPriceRanges.length > 0) return `Price (${filterState.selectedPriceRanges.length})`;
    if (key === 'properties' && filterState.selectedProperties.length > 0) return `Properties (${filterState.selectedProperties.length})`;
    return base;
  }, [filterState, activeFilterCount]);

  const isPillActive = useCallback((key: string): boolean => {
    if (key === 'sort') return hasActiveSort;
    if (key === 'type') return filterState.selectedTypes.length > 0;
    if (key === 'price') return filterState.selectedPriceRanges.length > 0;
    if (key === 'properties') return filterState.selectedProperties.length > 0;
    if (key === 'filters') return activeFilterCount > 0;
    return false;
  }, [filterState, activeFilterCount, hasActiveSort]);

  const handleFilterPillPress = useCallback((key: string) => {
    if (key === 'sort') {
      setSortSheetOpen(true);
      return;
    }
    let section: FilterSection = 'type';
    if (key === 'price') section = 'price';
    else if (key === 'properties') section = 'properties';
    else if (key === 'filters') {
      // Open the first section that has active filters, or default to 'type'
      section = filterState.selectedTypes.length > 0 ? 'type'
        : filterState.selectedPriceRanges.length > 0 ? 'price'
        : filterState.selectedProperties.length > 0 ? 'properties'
        : 'type';
    }
    setFilterSheetSection(section);
    resetDraft();
    setFilterSheetOpen(true);
  }, [resetDraft, filterState]);

  const quantityMap = useMemo(() => buildQuantityMap(cartItems), [cartItems]);

  const getQuantity = useCallback((productId: string) => {
    return quantityMap.get(productId) ?? 0;
  }, [quantityMap]);

  const handleAdd = useCallback((product: VendorProduct) => {
    if (!vendor || !vendorId || !householdId) return;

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
  }, [vendor, vendorId, householdId, addItem, clearCart]);

  const handleIncrement = useCallback((productId: string) => {
    const current = getQuantity(productId);
    updateQuantity(productId, current + 1);
  }, [getQuantity, updateQuantity]);

  const handleDecrement = useCallback((productId: string) => {
    const current = getQuantity(productId);
    updateQuantity(productId, current - 1);
  }, [getQuantity, updateQuantity]);

  const renderProduct = useCallback(({ item }: { item: VendorProduct }) => {
    // Invisible spacer to keep the last row's card at half-width
    if (item.id === '__spacer__') {
      return <View style={styles.spacerCard} />;
    }
    return (
      <ProductCard
        product={item}
        quantity={getQuantity(item.id)}
        onAdd={() => handleAdd(item)}
        onIncrement={() => handleIncrement(item.id)}
        onDecrement={() => handleDecrement(item.id)}
        onPress={() => router.push({
          pathname: '/product-detail',
          params: { productId: item.id, vendorId: vendorId ?? '' },
        })}
      />
    );
  }, [getQuantity, handleAdd, handleIncrement, handleDecrement, router, vendorId]);

  if (!vendor) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.centerContent}>
          <Text style={styles.loadingText}>{isLoading ? 'Loading...' : 'Vendor not found'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header: floating pills — spans full width, overlaps sidebar zone */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.back()}
          style={styles.headerPill}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={colors.light.textPrimary} />
        </Pressable>

        <View style={styles.vendorPill}>
          <Text style={styles.vendorPillName} numberOfLines={1}>{vendor.name}</Text>
          <Text style={styles.vendorPillAddress} numberOfLines={1}>
            Delivering to Home: Main gate...
          </Text>
        </View>

        <Pressable
          style={styles.headerPill}
          accessibilityRole="button"
          accessibilityLabel="Search"
        >
          <Search size={20} color={colors.light.textPrimary} />
        </Pressable>
      </View>

      {/* Main body: full-height sidebar + (filters + product grid) */}
      <View style={styles.mainBody}>
        {/* Full-height sidebar with shadow */}
        {categoryGroups.length > 1 && (
          <View style={styles.sidebarWrapper}>
            <CategorySidebar
              categories={sidebarCategories}
              activeKey={activeCategory}
              onSelect={setActiveCategory}
            />
            {/* Right shadow overlay */}
            <LinearGradient
              colors={['rgba(0,0,0,0.06)', 'rgba(0,0,0,0.02)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.sidebarShadow}
              pointerEvents="none"
            />
          </View>
        )}

        {/* Right column: filters + product grid */}
        <View style={styles.rightColumn}>
          {/* Filter pills row */}
          <View style={styles.filterRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
            >
              {FILTER_PILLS.map((filter) => {
                const Icon = filter.icon;
                const active = isPillActive(filter.key);
                const pillColor = active ? colors.light.cobalt : colors.light.textSecondary;
                return (
                  <View key={filter.key} style={styles.filterPillWrapper}>
                    <Pressable
                      style={[styles.filterPill, active && styles.filterPillActive]}
                      onPress={() => handleFilterPillPress(filter.key)}
                      accessibilityRole="button"
                      accessibilityLabel={filter.label}
                    >
                      <Icon size={13} color={pillColor} />
                      <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                        {getPillLabel(filter.key)}
                      </Text>
                      {/* Clear divider for Filters pill when active */}
                      {filter.key === 'filters' && activeFilterCount > 0 ? (
                        <>
                          <View style={styles.pillDivider} />
                          <Pressable
                            onPress={(e) => { e.stopPropagation(); clearAll(); }}
                            hitSlop={8}
                          >
                            <Text style={styles.pillClearText}>Clear</Text>
                          </Pressable>
                        </>
                      ) : (
                        <ChevronDown size={12} color={pillColor} />
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* Product grid with gradient bg */}
          <View style={styles.flex1}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: '#F0EDE7' }]} />
            <FlatList
              style={styles.flex1}
              data={displayProducts}
              keyExtractor={(item) => item.id}
              renderItem={renderProduct}
              numColumns={2}
              columnWrapperStyle={styles.gridRow}
              contentContainerStyle={styles.gridContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.centerContent}>
                  <ShoppingBag size={40} color={colors.light.textMuted} />
                  <Text style={styles.loadingText}>
                    {isLoading ? 'Loading products...' : 'No products available'}
                  </Text>
                </View>
              }
              ListHeaderComponent={
                activeCategory !== 'all' ? (
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                      {activeCategory} ({displayProducts.filter((p) => p.id !== '__spacer__').length})
                    </Text>
                  </View>
                ) : null
              }
            />
          </View>
        </View>
      </View>

      {/* Cart Bar */}
      <CartBar
        itemCount={itemCount}
        recentThumbnails={recentThumbnails}
        onPress={() => router.push('/checkout')}
      />

      {/* Filter bottom sheet */}
      <FilterBottomSheet
        isOpen={filterSheetOpen}
        onClose={() => { resetDraft(); setFilterSheetOpen(false); }}
        initialSection={filterSheetSection}
        typeCounts={typeCounts}
        selectedTypes={draftState.selectedTypes}
        onToggleType={toggleDraftType}
        priceRangeCounts={priceRangeCounts}
        selectedPriceRanges={draftState.selectedPriceRanges}
        onTogglePriceRange={toggleDraftPriceRange}
        propertyCounts={propertyCounts}
        selectedProperties={draftState.selectedProperties}
        onToggleProperty={toggleDraftProperty}
        onClear={clearDraft}
        onApply={() => {
          applyDraft();
          if (draftState.selectedTypes.length > 0) setActiveCategory('all');
          setFilterSheetOpen(false);
        }}
      />

      {/* Sort bottom sheet */}
      <SortBottomSheet
        isOpen={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        activeSort={filterState.sortBy}
        onSelect={setSortBy}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.raised,
  },
  flex1: {
    flex: 1,
  },

  // Header pills
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.light.raised,
  },
  headerPill: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.light.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  vendorPill: {
    flex: 1,
    backgroundColor: colors.light.canvas,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  vendorPillName: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  vendorPillAddress: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },

  // Main body
  mainBody: {
    flex: 1,
    flexDirection: 'row',
  },

  // Sidebar wrapper with shadow
  sidebarWrapper: {
    position: 'relative',
    zIndex: 1,
    minWidth: 60,
    maxWidth: 85,
  },
  sidebarShadow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: -6,
    width: 6,
  },

  // Right column (filters + grid)
  rightColumn: {
    flex: 1,
  },

  // Filter pills
  filterRow: {
    backgroundColor: colors.light.raised,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.border,
  },
  filterScroll: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.light.border,
    backgroundColor: colors.light.raised,
  },
  filterPillWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillDivider: {
    width: 1,
    height: 14,
    backgroundColor: colors.light.cobalt,
    opacity: 0.3,
    marginLeft: spacing.xs,
  },
  pillClearText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
    marginLeft: spacing.xs,
  },
  filterPillActive: {
    backgroundColor: colors.light.cobaltWash,
    borderColor: colors.light.cobalt,
  },
  filterPillText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  filterPillTextActive: {
    color: colors.light.cobalt,
    fontFamily: fontFamily.semibold,
  },

  // Product grid
  gridRow: {
    justifyContent: 'flex-start',
  },
  gridContent: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: 160,
  },
  sectionHeader: {
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Shared
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingTop: 60,
  },
  loadingText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textMuted,
  },
  spacerCard: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
});
