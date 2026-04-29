import { useState, useCallback } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useNavigation } from 'expo-router';
import { CommonActions } from '@react-navigation/routers';
import { CheckSquare, ShoppingBag, Wallet, Users } from 'lucide-react-native';
import { colors, spacing } from '~/theme/tokens';
import { SummaryTile, SectionErrorBoundary } from '~/components/ui';
import { SkeletonTile, SkeletonRow, SkeletonCard } from '~/components/ui/Skeleton';
import { DashboardHeader } from '~/components/home/DashboardHeader';
import { AttentionCard } from '~/components/home/AttentionCard';
import { QuickServicesGrid } from '~/components/home/QuickServicesGrid';
import { VendorStrip } from '~/components/home/VendorStrip';
import { HouseholdRow } from '~/components/home/HouseholdRow';
import { useHomeDashboard } from '~/hooks/useHomeDashboard';
import { formatCompact } from '~/utils/currency';

/**
 * Navigate to a screen inside the More tab's Stack with a clean stack state.
 * Dispatches an atomic reset so the stack is always [index, target].
 * Back from target → More index. No flash, no stale state.
 */
function useNavigateToMoreScreen() {
  const navigation = useNavigation();

  return useCallback((screenName: string) => {
    // Get the current Tabs state so we can preserve all other tabs
    const tabsNav = navigation.getParent();
    if (!tabsNav) return;

    const tabsState = tabsNav.getState();
    if (!tabsState) return;

    const moreTabIndex = tabsState.routes.findIndex(
      (r: { name: string }) => r.name === '(more)'
    );
    if (moreTabIndex === -1) return;

    // Atomically reset: switch to More tab with stack [index, screenName]
    tabsNav.dispatch(
      CommonActions.reset({
        ...tabsState,
        index: moreTabIndex,
        routes: tabsState.routes.map((route: any, i: number) => {
          if (i === moreTabIndex) {
            return {
              ...route,
              state: {
                index: 1,
                routes: [
                  { name: 'index' },
                  { name: screenName },
                ],
              },
            };
          }
          return route;
        }),
      })
    );
  }, [navigation]);
}

export default function HomeScreen() {
  const router = useRouter();
  const navigateToMoreScreen = useNavigateToMoreScreen();
  const {
    profile,
    summary,
    attention,
    hasAttention,
    vendorCategories,
    recentVendors,
    staffSummary,
    vehiclesSummary,
    loading,
    refetchAll,
  } = useHomeDashboard();

  const [refreshing, setRefreshing] = useState(false);
  const firstName = profile?.full_name?.split(' ')[0] ?? '';

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchAll();
    setRefreshing(false);
  }, [refetchAll]);

  // Memoized navigation callbacks
  const navTasks = useCallback(() =>
    router.navigate('/(app)/(tasks)/'), [router]);

  const navOrdersMyOrders = useCallback(() =>
    router.navigate('/(app)/(more)/orders'), [router]);

  const navExpenses = useCallback(() =>
    router.navigate('/(app)/(expense)/'), [router]);

  const navStaff = useCallback(() =>
    navigateToMoreScreen('staff'), [navigateToMoreScreen]);

  const navVehicles = useCallback(() =>
    navigateToMoreScreen('vehicles'), [navigateToMoreScreen]);

  const navOrderBrowse = useCallback(() =>
    router.navigate('/(app)/(order)/'), [router]);

  const navCategory = useCallback((category: string) =>
    router.navigate({
      pathname: '/(app)/(order)/',
      params: { category },
    }), [router]);

  const navVendor = useCallback((id: string) =>
    router.navigate(`/store/${id}`), [router]);

  const spendDisplay = summary.monthSpend > 0
    ? formatCompact(summary.monthSpend)
    : '--';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 1. Header — always */}
        <SectionErrorBoundary label="dashboard header">
          <DashboardHeader firstName={firstName} />
        </SectionErrorBoundary>

        {/* 2. Attention Card — conditional (above summary) */}
        {hasAttention && (
          <SectionErrorBoundary label="attention card" onRetry={refetchAll}>
            <AttentionCard
              overdueTasks={attention.overdueTasks}
              pendingOrders={attention.pendingOrders}
              unverifiedExpenses={attention.unverifiedExpenses}
              onTapTasks={navTasks}
              onTapOrders={navOrdersMyOrders}
              onTapExpenses={navExpenses}
            />
          </SectionErrorBoundary>
        )}

        {/* 3. Summary Strip — 2x2 grid */}
        <SectionErrorBoundary label="summary tiles" onRetry={refetchAll}>
        {loading.tasks || loading.orders || loading.expenses || loading.staff ? (
          <>
            <View style={styles.tilesRow}>
              <SkeletonTile style={styles.tile} />
              <SkeletonTile style={styles.tile} />
            </View>
            <View style={styles.tilesRow}>
              <SkeletonTile style={styles.tile} />
              <SkeletonTile style={styles.tile} />
            </View>
          </>
        ) : (
          <>
            <View style={styles.tilesRow}>
              <SummaryTile
                icon={CheckSquare}
                label="Tasks Due"
                value={String(summary.tasksDue)}
                onPress={navTasks}
                style={styles.tile}
              />
              <SummaryTile
                icon={ShoppingBag}
                label="Active Orders"
                value={String(summary.activeOrders)}
                onPress={navOrdersMyOrders}
                style={styles.tile}
              />
            </View>
            <View style={styles.tilesRow}>
              <SummaryTile
                icon={Wallet}
                label="This Month"
                value={spendDisplay}
                onPress={navExpenses}
                style={styles.tile}
              />
              <SummaryTile
                icon={Users}
                label="Staff"
                value={String(summary.staffCount)}
                onPress={navStaff}
                style={styles.tile}
              />
            </View>
          </>
        )}
        </SectionErrorBoundary>

        {/* 4. Quick Services — always */}
        <SectionErrorBoundary label="quick services" onRetry={refetchAll}>
          <QuickServicesGrid
            categories={vendorCategories}
            onSelectCategory={navCategory}
            onSeeAll={navOrderBrowse}
          />
        </SectionErrorBoundary>

        {/* 5. Vendor Strip */}
        <SectionErrorBoundary label="vendor strip" onRetry={refetchAll}>
          <VendorStrip
            vendors={recentVendors}
            onSelectVendor={navVendor}
            onSeeAll={navOrderBrowse}
          />
        </SectionErrorBoundary>

        {/* 6. Household Row — conditional */}
        {(staffSummary.length > 0 || vehiclesSummary.length > 0) && (
          <SectionErrorBoundary label="household row" onRetry={refetchAll}>
            <HouseholdRow
              staffCount={staffSummary.length}
              vehicles={vehiclesSummary}
              onTapStaff={navStaff}
              onTapVehicles={navVehicles}
            />
          </SectionErrorBoundary>
        )}

        {/* Tab bar clearance */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  scroll: {
    paddingTop: spacing.lg,
  },
  tilesRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing['3xl'],
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  tile: {
    flex: 1,
  },
  bottomSpacer: {
    height: 100,
  },
});
