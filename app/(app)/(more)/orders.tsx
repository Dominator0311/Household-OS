import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { Package } from 'lucide-react-native';
import { colors, spacing, fontSize, layout } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { FilterRow } from '~/components/ui/FilterRow';
import { OrderCard, OrderDetail } from '~/components/order';
import { BottomSheetModal } from '~/components/ui';
import { SkeletonCard } from '~/components/ui/Skeleton';
import { EmptyState } from '~/components/ui/EmptyState';
import { ErrorState } from '~/components/ui/ErrorState';
import { useOrders, useCancelOrder } from '~/hooks/useOrders';
import { useAuth } from '~/hooks/useAuth';
import type { Order, OrderItem } from '~/types/models';

type OrderWithItems = Order & { order_items: OrderItem[] };

const ORDER_STATUSES = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function MyOrdersScreen() {
  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: orders = [], isLoading, isError, isRefetching, refetch } = useOrders(householdId);
  const cancelOrder = useCancelOrder();

  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);

  const filteredOrders = useMemo(() => {
    const result = (orders as OrderWithItems[]).slice();
    if (statusFilter !== 'all') {
      return result.filter((o) => o.status === statusFilter);
    }
    return result;
  }, [orders, statusFilter]);

  const handleCancelOrder = useCallback((orderId: string) => {
    cancelOrder.mutate(orderId, {
      onSuccess: () => setSelectedOrder(null),
    });
  }, [cancelOrder]);

  const renderOrderItem = useCallback(({ item }: { item: OrderWithItems }) => (
    <View style={styles.listItem}>
      <OrderCard
        order={item}
        onPress={() => setSelectedOrder(item)}
      />
    </View>
  ), []);

  return (
    <View style={styles.container}>
      {/* Status filter */}
      <FilterRow
        filters={ORDER_STATUSES}
        activeKey={statusFilter}
        onSelect={setStatusFilter}
        style={styles.filterRow}
      />

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.light.cobalt} />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.skeletonContainer}>
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </View>
          ) : isError ? (
            <ErrorState message="Check your connection and try again" onRetry={() => refetch()} />
          ) : (
            <EmptyState
              icon={Package}
              title={statusFilter !== 'all' ? 'No matching orders' : 'No orders yet'}
              subtitle={statusFilter !== 'all' ? 'Try adjusting your filters' : 'Your order history will appear here'}
            />
          )
        }
      />

      {/* Order Detail Bottom Sheet */}
      <BottomSheetModal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        snapPoints={['70%']}
      >
        {selectedOrder && (
          <OrderDetail
            order={selectedOrder}
            onCancel={() => handleCancelOrder(selectedOrder.id)}
            cancelLoading={cancelOrder.isPending}
          />
        )}
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  filterRow: {
    paddingVertical: spacing.md,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: layout.contentBottomPadding,
  },
  listItem: {
    marginBottom: spacing.md,
  },
  skeletonContainer: {
    paddingTop: spacing.md,
  },
});
