import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShoppingBag } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { colors, spacing, fontSize } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { SearchShell, SectionErrorBoundary } from '~/components/ui';
import { VendorCard, CategoryCircles, CATEGORIES } from '~/components/order';
import { SkeletonCard } from '~/components/ui/Skeleton';
import { EmptyState } from '~/components/ui/EmptyState';
import { ErrorState } from '~/components/ui/ErrorState';
import { useVendors } from '~/hooks/useVendors';
import type { Vendor } from '~/types/models';

function OrderHubScreen() {
  const router = useRouter();
  const { category: categoryParam } = useLocalSearchParams<{
    category?: string;
  }>();

  const { data: vendors = [], isLoading: vendorsLoading, isError: vendorsError, isRefetching: vendorsRefetching, refetch: refetchVendors } = useVendors();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Handle params from cross-tab navigation (Home dashboard)
  const lastConsumedCategory = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (categoryParam && categoryParam !== lastConsumedCategory.current) {
      if (CATEGORIES.some(c => c.key === categoryParam)) {
        setCategoryFilter(categoryParam);
      }
      lastConsumedCategory.current = categoryParam;
    }
  }, [categoryParam]);

  // Filter vendors
  const filteredVendors = useMemo(() => {
    let result = vendors as Vendor[];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((v) => v.name.toLowerCase().includes(q));
    }
    if (categoryFilter !== 'all') {
      result = result.filter((v) => v.category === categoryFilter);
    }
    return result;
  }, [vendors, search, categoryFilter]);

  const renderVendorItem = useCallback(({ item }: { item: Vendor }) => (
    <View style={styles.listItem}>
      <VendorCard
        vendor={item}
        onPress={() => router.push(`/store/${item.id}`)}
      />
    </View>
  ), [router]);

  const listHeader = useMemo(() => (
    <View style={styles.listHeader}>
      <Text style={styles.resultCount}>
        {filteredVendors.length} {filteredVendors.length === 1 ? 'vendor' : 'vendors'} available
      </Text>
    </View>
  ), [filteredVendors.length]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search bar — full width, prominent */}
      <View style={styles.searchContainer}>
        <SearchShell
          placeholder="Search for vendors or products..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Category circles — horizontal scroll */}
      <CategoryCircles activeKey={categoryFilter} onSelect={setCategoryFilter} />

      {/* Vendor list */}
      <FlatList
        data={filteredVendors}
        keyExtractor={(item) => item.id}
        renderItem={renderVendorItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={listHeader}
        refreshControl={
          <RefreshControl refreshing={vendorsRefetching} onRefresh={refetchVendors} tintColor={colors.light.cobalt} />
        }
        ListEmptyComponent={
          vendorsLoading ? (
            <View style={styles.skeletonContainer}>
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </View>
          ) : vendorsError ? (
            <ErrorState message="Check your connection and try again" onRetry={() => refetchVendors()} />
          ) : (
            <EmptyState
              icon={ShoppingBag}
              title="No vendors found"
              subtitle={search || categoryFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Vendors will appear here once added'}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  listHeader: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  resultCount: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
  },
  listItem: {
    marginBottom: spacing.lg,
  },
  skeletonContainer: {
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
});

export default function OrderHubScreenWithBoundary() {
  return (
    <SectionErrorBoundary label="vendor list">
      <OrderHubScreen />
    </SectionErrorBoundary>
  );
}
