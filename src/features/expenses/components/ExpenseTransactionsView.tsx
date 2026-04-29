import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  SectionList,
  Pressable,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { Calendar, Camera, Receipt } from 'lucide-react-native';
import { FilterDropdown } from '~/components/ui/FilterDropdown';
import { StatusPill } from '~/components/ui/StatusPill';
import { EmptyState } from '~/components/ui/EmptyState';
import { ErrorState } from '~/components/ui/ErrorState';
import { SkeletonRow } from '~/components/ui/Skeleton';
import { colors, spacing, radii, fontSize, shadows, layout } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import { getExpenseCategoryIcon, EXPENSE_CATEGORIES } from '~/utils/categoryIcons';
import { formatExpenseDate } from '~/features/expenses/utils/dateRanges';
import type { ExpenseWithPhotos } from '~/services/expenses';
import type { ExpenseFilterOption, ExpenseListSection } from '~/features/expenses/types';

const CATEGORY_FILTERS = [
  { key: 'all', label: 'All' },
  ...EXPENSE_CATEGORIES.map((category) => ({ key: category, label: category })),
];

type Props = {
  sections: ExpenseListSection[];
  isLoading: boolean;
  isError: boolean;
  isRefetching: boolean;
  onRefresh: () => void;
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  spentByFilter: string;
  spentByOptions: ExpenseFilterOption[];
  onSpentByChange: (value: string) => void;
  timeLabel: string;
  onPressTimeFilter: () => void;
  onAddExpense: () => void;
  onSelectExpense: (expenseId: string) => void;
};

export function ExpenseTransactionsView({
  sections,
  isLoading,
  isError,
  isRefetching,
  onRefresh,
  categoryFilter,
  onCategoryChange,
  spentByFilter,
  spentByOptions,
  onSpentByChange,
  timeLabel,
  onPressTimeFilter,
  onAddExpense,
  onSelectExpense,
}: Props) {
  const renderItem = useCallback(
    ({ item }: { item: ExpenseWithPhotos }) => {
      const Icon = getExpenseCategoryIcon(item.category);
      const hasPhotos = !!(item.expense_photos?.length);
      return (
        <Pressable style={styles.expenseRow} onPress={() => onSelectExpense(item.id)} accessibilityRole="button" accessibilityLabel={`${item.description || item.category}, ${formatCurrency(item.amount)}`}>
          <View style={styles.iconCircle}>
            <Icon size={18} color={colors.light.cobalt} />
          </View>
          <View style={styles.expenseCopy}>
            <Text style={styles.expenseTitle} numberOfLines={1}>
              {item.description || item.category}
            </Text>
            <Text style={styles.expenseMeta} numberOfLines={1}>
              {item.spent_by_label} · {formatExpenseDate(item.expense_date)}
            </Text>
            <View style={styles.metaRow}>
              <StatusPill
                label={item.verification_status}
                variant={item.verification_status === 'verified' ? 'verified' : item.verification_status === 'claimed' ? 'claimed' : 'pending'}
              />
              {hasPhotos ? (
                <View style={styles.receiptBadge}>
                  <Camera size={10} color={colors.light.cobalt} />
                  <Text style={styles.receiptBadgeText}>{item.expense_photos!.length}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <Text style={styles.expenseAmount}>{formatCurrency(item.amount)}</Text>
        </Pressable>
      );
    },
    [onSelectExpense],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: ExpenseListSection }) => (
      <Text style={styles.sectionHeader}>{section.title}</Text>
    ),
    [],
  );

  const listHeader = useMemo(() => (
    <>
      <View style={styles.filterRow}>
        <FilterDropdown
          label="Category"
          options={CATEGORY_FILTERS}
          activeKey={categoryFilter}
          onSelect={onCategoryChange}
        />
        <Pressable style={styles.timePill} onPress={onPressTimeFilter} accessibilityRole="button" accessibilityLabel={`Time filter: ${timeLabel}`}>
          <Calendar size={12} color={colors.light.cobalt} />
          <Text style={styles.timePillText}>{timeLabel}</Text>
        </Pressable>
      </View>

      {spentByOptions.length > 2 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.spentByRow}
        >
          {spentByOptions.map((option) => {
            const active = spentByFilter === option.key;
            return (
              <Pressable
                key={option.key}
                style={[styles.spentByPill, active && styles.spentByPillActive]}
                onPress={() => onSpentByChange(option.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter by ${option.label}`}
              >
                <Text style={[styles.spentByLabel, active && styles.spentByLabelActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </>
  ), [categoryFilter, onCategoryChange, onPressTimeFilter, timeLabel, spentByOptions, spentByFilter, onSpentByChange]);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      renderSectionHeader={renderSectionHeader}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.light.cobalt} />
      }
      ListHeaderComponent={listHeader}
      ListEmptyComponent={
        isLoading ? (
          <View style={styles.skeletonWrap}>
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonRow key={index} />
            ))}
          </View>
        ) : isError ? (
          <ErrorState message="Check your connection and try again" onRetry={onRefresh} />
        ) : (
          <EmptyState
            icon={Receipt}
            title="No expenses found"
            subtitle="Try a different filter or add a new expense."
            actionLabel="Add expense"
            onAction={onAddExpense}
          />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: layout.contentBottomPadding,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
  },
  timePillText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  spentByRow: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  spentByPill: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.light.raised,
    ...shadows.sm,
  },
  spentByPillActive: {
    backgroundColor: colors.light.cobaltWash,
  },
  spentByLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  spentByLabelActive: {
    color: colors.light.cobalt,
    fontFamily: fontFamily.semibold,
  },
  sectionHeader: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
    paddingVertical: spacing.sm,
    paddingTop: spacing.md,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    ...shadows.md,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseCopy: {
    flex: 1,
    gap: 3,
  },
  expenseTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  expenseMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  receiptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
  },
  receiptBadgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
  },
  expenseAmount: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  skeletonWrap: {
    paddingTop: spacing.md,
  },
});
