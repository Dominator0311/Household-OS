import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Car,
  Plus,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Fuel,
} from 'lucide-react-native';
import { colors, spacing, radii, fontSize, layout, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { SkeletonRow } from '~/components/ui/Skeleton';
import { EmptyState } from '~/components/ui/EmptyState';
import { ErrorState } from '~/components/ui/ErrorState';
import { useVehicles, useDeleteVehicle } from '~/hooks/useVehicles';
import { useAuth } from '~/hooks/useAuth';
import { showSuccess, showError } from '~/utils/toast';
import type { Vehicle } from '~/types/models';

export default function VehiclesScreen() {
  const router = useRouter();
  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: vehicles = [], isLoading, isError, isRefetching, refetch } = useVehicles(householdId);
  const deleteVehicle = useDeleteVehicle();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleDelete = useCallback(
    (vehicleId: string) => {
      Alert.alert('Delete Vehicle', 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            deleteVehicle.mutate(vehicleId, {
              onSuccess: () => {
                setExpandedId(null);
                showSuccess('Vehicle deleted');
              },
              onError: () => showError('Failed to delete vehicle'),
            }),
        },
      ]);
    },
    [deleteVehicle],
  );

  const renderItem = useCallback(
    ({ item }: { item: Vehicle }) => {
      const isExpanded = expandedId === item.id;

      return (
        <Pressable
          style={styles.card}
          onPress={() => setExpandedId(isExpanded ? null : item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}${item.registration ? `, ${item.registration}` : ''}`}
        >
          <View style={styles.mainRow}>
            <View style={styles.iconCircle}>
              <Car size={18} color={colors.light.cobalt} />
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {[item.vehicle_type, item.fuel_type].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {item.registration && (
              <Text style={styles.registration}>{item.registration}</Text>
            )}
            {isExpanded ? (
              <ChevronUp size={16} color={colors.light.textMuted} />
            ) : (
              <ChevronDown size={16} color={colors.light.textMuted} />
            )}
          </View>

          {isExpanded && (
            <View style={styles.expanded}>
              {item.fuel_type && (
                <View style={styles.detailRow}>
                  <Fuel size={14} color={colors.light.textMuted} />
                  <Text style={styles.detailText}>{item.fuel_type}</Text>
                </View>
              )}
              <View style={styles.actionRow}>
                <Pressable
                  style={styles.actionBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${item.name}`}
                  onPress={() =>
                    router.push({
                      pathname: '/modals/add-vehicle',
                      params: { vehicleId: item.id },
                    })
                  }
                >
                  <Pencil size={14} color={colors.light.cobalt} />
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.actionBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${item.name}`}
                  onPress={() => handleDelete(item.id)}
                >
                  <Trash2 size={14} color={colors.light.danger} />
                  <Text style={[styles.actionText, { color: colors.light.danger }]}>
                    Delete
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </Pressable>
      );
    },
    [expandedId, router, handleDelete],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={vehicles as Vehicle[]}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.light.cobalt} />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.skeletonContainer}>
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </View>
          ) : isError ? (
            <ErrorState message="Check your connection and try again" onRetry={() => refetch()} />
          ) : (
            <EmptyState
              icon={Car}
              title="No vehicles yet"
              subtitle="Tap + to add a household vehicle"
              actionLabel="Add vehicle"
              onAction={() => router.push('/modals/add-vehicle')}
            />
          )
        }
      />

      <Pressable
        style={styles.fab}
        onPress={() => router.push('/modals/add-vehicle')}
        accessibilityRole="button"
        accessibilityLabel="Add vehicle"
      >
        <Plus size={26} color={colors.light.raised} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  card: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  meta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  registration: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    backgroundColor: colors.light.canvas,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
    overflow: 'hidden',
    marginRight: spacing.xs,
  },
  expanded: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.light.border,
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  skeletonContainer: {
    paddingTop: spacing.md,
  },
  fab: {
    position: 'absolute',
    bottom: layout.fabBottom,
    right: layout.fabRight,
    width: layout.fabSize,
    height: layout.fabSize,
    borderRadius: layout.fabSize / 2,
    backgroundColor: colors.light.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: layout.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
});
