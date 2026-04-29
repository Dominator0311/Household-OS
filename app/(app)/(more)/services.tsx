import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  SectionList,
  Pressable,
  StyleSheet,
  RefreshControl,
  Linking,
} from 'react-native';
import {
  Wrench,
  Phone,
  Star,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { colors, spacing, radii, fontSize, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { SearchShell } from '~/components/ui';
import { SkeletonRow } from '~/components/ui/Skeleton';
import { EmptyState } from '~/components/ui/EmptyState';
import { ErrorState } from '~/components/ui/ErrorState';
import { useServices } from '~/hooks/useServices';
import { getServiceCategoryIcon } from '~/utils/categoryIcons';
import { showError } from '~/utils/toast';
import { formatPhone, isValidTelLinkInput } from '~/utils/phone';
import type { ServiceProvider } from '~/types/models';

export default function ServicesScreen() {
  const { data: services = [], isLoading, isError, isRefetching, refetch } = useServices();

  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = services as ServiceProvider[];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q),
      );
    }
    return result;
  }, [services, search]);

  const sections = useMemo(() => {
    const groups: Record<string, ServiceProvider[]> = {};
    filtered.forEach((s) => {
      if (!groups[s.category]) groups[s.category] = [];
      groups[s.category].push(s);
    });
    return Object.entries(groups)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([category, data]) => ({ title: category, data }));
  }, [filtered]);

  const handleCall = (phone: string) => {
    // Validate the phone string before passing to the OS URL handler.
    // Defense in depth against any future write path that might land a
    // malformed value in the service_providers table — Security HIGH-6.
    if (!isValidTelLinkInput(phone)) {
      showError('Invalid phone number');
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const renderItem = useCallback(
    ({ item }: { item: ServiceProvider }) => {
      const Icon = getServiceCategoryIcon(item.category);
      const isExpanded = expandedId === item.id;

      return (
        <Pressable
          style={styles.card}
          onPress={() => setExpandedId(isExpanded ? null : item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${item.category}`}
        >
          <View style={styles.mainRow}>
            <View style={styles.iconCircle}>
              <Icon size={18} color={colors.light.cobalt} />
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.category}>{item.category}</Text>
            </View>
            {item.phone && (
              <Pressable
                style={styles.phoneBtn}
                onPress={() => handleCall(item.phone!)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Call ${item.name}`}
              >
                <Phone size={16} color={colors.light.cobalt} />
              </Pressable>
            )}
            {item.rating != null && (
              <View style={styles.ratingBadge}>
                <Star size={12} color={colors.light.warning} fill={colors.light.warning} />
                <Text style={styles.ratingText}>{item.rating}</Text>
              </View>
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
                <Pressable onPress={() => handleCall(item.phone!)} accessibilityRole="link" accessibilityLabel={`Call ${formatPhone(item.phone)}`}>
                  <Text style={styles.phoneText}>{formatPhone(item.phone)}</Text>
                </Pressable>
              )}
              {item.address && (
                <Text style={styles.detailText}>{item.address}</Text>
              )}
              {item.description && (
                <Text style={styles.detailText}>{item.description}</Text>
              )}
              {item.notes && (
                <Text style={styles.notes}>{item.notes}</Text>
              )}
            </View>
          )}
        </Pressable>
      );
    },
    [expandedId],
  );

  return (
    <View style={styles.container}>
      <SearchShell
        placeholder="Search services..."
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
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
              icon={Wrench}
              title={search ? 'No matching services' : 'No services available yet'}
              subtitle={search ? 'Try a different search term' : 'Services will appear here once they\'re added'}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  search: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
    paddingVertical: spacing.sm,
    backgroundColor: colors.light.canvas,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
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
  category: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  phoneBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  expanded: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.light.border,
    gap: spacing.sm,
  },
  phoneText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.cobalt,
  },
  detailText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  notes: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
    fontStyle: 'italic',
  },
  skeletonContainer: {
    paddingTop: spacing.md,
  },
});
