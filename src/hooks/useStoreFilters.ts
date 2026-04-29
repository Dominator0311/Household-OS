import { useState, useMemo, useCallback } from 'react';
import type { VendorProduct } from '~/types/models';

export type SortOption = 'relevance' | 'price_low_high' | 'price_high_low';
export type PriceRange = 'below_99' | 'above_100';
export type FilterSection = 'type' | 'price' | 'properties';

export type StoreFilterState = {
  selectedTypes: string[];
  selectedPriceRanges: PriceRange[];
  selectedProperties: string[];
  sortBy: SortOption;
};

const PRICE_RANGES: { key: PriceRange; label: string; min: number; max: number }[] = [
  { key: 'below_99', label: 'Below ₹99', min: 0, max: 99 },
  { key: 'above_100', label: 'Above ₹100', min: 100, max: Infinity },
];

const INITIAL_STATE: StoreFilterState = {
  selectedTypes: [],
  selectedPriceRanges: [],
  selectedProperties: [],
  sortBy: 'relevance',
};

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((i) => i !== item)
    : [...list, item];
}

const PRICE_RANGE_MAP = new Map(PRICE_RANGES.map((r) => [r.key, r]));

function matchesPriceRange(price: number, ranges: PriceRange[]): boolean {
  if (ranges.length === 0) return true;
  return ranges.some((key) => {
    const range = PRICE_RANGE_MAP.get(key);
    return range ? price >= range.min && price <= range.max : false;
  });
}

export function useStoreFilters(products: VendorProduct[]) {
  const [filterState, setFilterState] = useState<StoreFilterState>(INITIAL_STATE);
  const [draftState, setDraftState] = useState<StoreFilterState>(INITIAL_STATE);

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const cat = p.category || 'General';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([key, count]) => ({ key, label: key, count }))
      .sort((a, b) => b.count - a.count);
  }, [products]);

  const priceRangeCounts = useMemo(() =>
    PRICE_RANGES.map((range) => ({
      key: range.key,
      label: range.label,
      count: products.filter((p) => p.price >= range.min && p.price <= range.max).length,
    })),
    [products],
  );

  const propertyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (p.badge) {
        counts.set(p.badge, (counts.get(p.badge) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([key, count]) => ({ key, label: key, count }))
      .sort((a, b) => b.count - a.count);
  }, [products]);

  const filteredAndSortedProducts = useMemo(() => {
    let result = [...products];

    if (filterState.selectedTypes.length > 0) {
      const typeSet = new Set(filterState.selectedTypes);
      result = result.filter((p) => typeSet.has(p.category || 'General'));
    }

    if (filterState.selectedPriceRanges.length > 0) {
      result = result.filter((p) => matchesPriceRange(p.price, filterState.selectedPriceRanges));
    }

    if (filterState.selectedProperties.length > 0) {
      const propSet = new Set(filterState.selectedProperties);
      result = result.filter((p) => p.badge && propSet.has(p.badge));
    }

    switch (filterState.sortBy) {
      case 'price_low_high':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price_high_low':
        result.sort((a, b) => b.price - a.price);
        break;
      default:
        result.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    }

    return result;
  }, [products, filterState]);

  const activeFilterCount =
    filterState.selectedTypes.length +
    filterState.selectedPriceRanges.length +
    filterState.selectedProperties.length;
  const hasActiveSort = filterState.sortBy !== 'relevance';

  const toggleDraftType = useCallback((category: string) => {
    setDraftState((prev) => ({
      ...prev,
      selectedTypes: toggleItem(prev.selectedTypes, category),
    }));
  }, []);

  const toggleDraftPriceRange = useCallback((range: PriceRange) => {
    setDraftState((prev) => ({
      ...prev,
      selectedPriceRanges: toggleItem(prev.selectedPriceRanges, range),
    }));
  }, []);

  const toggleDraftProperty = useCallback((property: string) => {
    setDraftState((prev) => ({
      ...prev,
      selectedProperties: toggleItem(prev.selectedProperties, property),
    }));
  }, []);

  const clearDraft = useCallback(() => {
    setDraftState((prev) => ({
      ...prev,
      selectedTypes: [],
      selectedPriceRanges: [],
      selectedProperties: [],
    }));
  }, []);

  const clearAll = useCallback(() => {
    setFilterState(INITIAL_STATE);
    setDraftState(INITIAL_STATE);
  }, []);

  const applyDraft = useCallback(() => {
    setFilterState((prev) => ({
      ...prev,
      selectedTypes: draftState.selectedTypes,
      selectedPriceRanges: draftState.selectedPriceRanges,
      selectedProperties: draftState.selectedProperties,
    }));
  }, [draftState]);

  const resetDraft = useCallback(() => {
    setDraftState(filterState);
  }, [filterState]);

  const setSortBy = useCallback((sort: SortOption) => {
    setFilterState((prev) => ({ ...prev, sortBy: sort }));
    setDraftState((prev) => ({ ...prev, sortBy: sort }));
  }, []);

  return {
    filterState,
    draftState,
    filteredAndSortedProducts,
    typeCounts,
    priceRangeCounts,
    propertyCounts,
    activeFilterCount,
    hasActiveSort,
    toggleDraftType,
    toggleDraftPriceRange,
    toggleDraftProperty,
    setSortBy,
    clearDraft,
    clearAll,
    applyDraft,
    resetDraft,
  };
}
