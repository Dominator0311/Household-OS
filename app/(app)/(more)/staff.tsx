import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  RefreshControl,
  Linking,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Users, Plus, Phone, ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react-native';
import { colors, spacing, radii, fontSize, layout, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { SkeletonRow } from '~/components/ui/Skeleton';
import { EmptyState } from '~/components/ui/EmptyState';
import { ErrorState } from '~/components/ui/ErrorState';
import { useStaff, useDeleteStaff } from '~/hooks/useStaff';
import { useAuth } from '~/hooks/useAuth';
import { showSuccess, showError } from '~/utils/toast';
import { formatPhone, isValidTelLinkInput } from '~/utils/phone';
import type { StaffMember } from '~/types/models';

const ROLE_INITIAL_COLORS: Record<string, string> = {
  Cook: colors.light.warning,
  Driver: colors.light.cobalt,
  Maid: colors.light.success,
  Gardener: colors.light.success,
  Guard: colors.light.info,
  Nanny: colors.light.warning,
  Other: colors.light.textMuted,
};

export default function StaffScreen() {
  const router = useRouter();
  const { activeHousehold } = useAuth();
  const householdId = activeHousehold?.id;

  const { data: staff = [], isLoading, isError, isRefetching, refetch } = useStaff(householdId);
  const deleteStaff = useDeleteStaff();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleCall = (phone: string) => {
    // Validate the phone string before passing to the OS URL handler.
    // Defense in depth against any future write path that might land a
    // malformed value in the staff table — see Security HIGH-6.
    if (!isValidTelLinkInput(phone)) {
      showError('Invalid phone number');
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const handleDelete = useCallback(
    (staffId: string) => {
      Alert.alert('Remove Staff', 'This will deactivate the staff member.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            deleteStaff.mutate(staffId, {
              onSuccess: () => {
                setExpandedId(null);
                showSuccess('Staff member removed');
              },
              onError: () => showError('Failed to remove staff member'),
            }),
        },
      ]);
    },
    [deleteStaff],
  );

  const renderItem = useCallback(
    ({ item }: { item: StaffMember }) => {
      const isExpanded = expandedId === item.id;
      const initial = item.name.charAt(0).toUpperCase();
      const roleColor = ROLE_INITIAL_COLORS[item.role] || colors.light.textMuted;

      return (
        <Pressable
          style={styles.card}
          onPress={() => setExpandedId(isExpanded ? null : item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${item.role}`}
        >
          <View style={styles.mainRow}>
            <View style={[styles.avatar, { backgroundColor: roleColor + '20' }]}>
              <Text style={[styles.avatarText, { color: roleColor }]}>{initial}</Text>
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.role}>{item.role}</Text>
            </View>
            {item.salary_label && (
              <Text style={styles.salary}>{item.salary_label}</Text>
            )}
            {isExpanded ? (
              <ChevronUp size={16} color={colors.light.textMuted} />
            ) : (
              <ChevronDown size={16} color={colors.light.textMuted} />
            )}
          </View>

          {isExpanded && (
            <View style={styles.expanded}>
              {item.phone && (
                <Pressable style={styles.phoneRow} onPress={() => handleCall(item.phone!)} accessibilityRole="button" accessibilityLabel={`Call ${item.name}`}>
                  <Phone size={14} color={colors.light.cobalt} />
                  <Text style={styles.phoneText}>{formatPhone(item.phone)}</Text>
                </Pressable>
              )}
              {item.notes && <Text style={styles.notes}>{item.notes}</Text>}
              <View style={styles.actionRow}>
                <Pressable
                  style={styles.actionBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${item.name}`}
                  onPress={() =>
                    router.push({
                      pathname: '/modals/add-staff',
                      params: { staffId: item.id },
                    })
                  }
                >
                  <Pencil size={14} color={colors.light.cobalt} />
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.actionBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name}`}
                  onPress={() => handleDelete(item.id)}
                >
                  <Trash2 size={14} color={colors.light.danger} />
                  <Text style={[styles.actionText, { color: colors.light.danger }]}>
                    Remove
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
        data={staff as StaffMember[]}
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
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </View>
          ) : isError ? (
            <ErrorState message="Check your connection and try again" onRetry={() => refetch()} />
          ) : (
            <EmptyState
              icon={Users}
              title="No staff members yet"
              subtitle="Tap + to add household staff"
              actionLabel="Add staff"
              onAction={() => router.push('/modals/add-staff')}
            />
          )
        }
      />

      {/* FAB */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/modals/add-staff')}
        accessibilityRole="button"
        accessibilityLabel="Add staff member"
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
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
  },
  info: {
    flex: 1,
  },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  role: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  salary: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginRight: spacing.xs,
  },
  expanded: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.light.border,
    gap: spacing.sm,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  phoneText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  notes: {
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
