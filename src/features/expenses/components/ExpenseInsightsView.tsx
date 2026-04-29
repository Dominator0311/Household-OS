import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { PieChart, Users, Wallet } from 'lucide-react-native';
import { SummaryTile } from '~/components/ui/SummaryTile';
import { colors, spacing, radii, fontSize, shadows, layout } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import { getExpenseCategoryIcon } from '~/utils/categoryIcons';
import { formatExpenseDate } from '~/features/expenses/utils/dateRanges';
import type { ExpenseWithPhotos } from '~/services/expenses';
import type { ExpenseCategoryInsight, ExpensePersonInsight } from '~/features/expenses/types';

type Props = {
  total: number;
  categoryInsights: ExpenseCategoryInsight[];
  personInsights: ExpensePersonInsight[];
  topExpenses: ExpenseWithPhotos[];
  selectedCategory: string | null;
  onSelectCategory: (category: string) => void;
  onSelectExpense: (expenseId: string) => void;
};

export function ExpenseInsightsView({
  total,
  categoryInsights,
  personInsights,
  topExpenses,
  selectedCategory,
  onSelectCategory,
  onSelectExpense,
}: Props) {
  const focusedCategory = categoryInsights.find((item) => item.category === selectedCategory) ?? categoryInsights[0];

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.tileRow}>
        <SummaryTile icon={Wallet} label="Tracked total" value={formatCurrency(total)} style={styles.tile} />
        <SummaryTile
          icon={PieChart}
          label="Top category"
          value={focusedCategory ? focusedCategory.category : 'No data'}
          style={styles.tile}
        />
        <SummaryTile
          icon={Users}
          label="Top spender"
          value={personInsights[0]?.spentBy ?? 'No data'}
          style={styles.tile}
        />
      </View>

      {focusedCategory ? (
        <View style={styles.focusCard}>
          <Text style={styles.focusEyebrow}>Selected category</Text>
          <Text style={styles.focusTitle}>{focusedCategory.category}</Text>
          <Text style={styles.focusAmount}>{formatCurrency(focusedCategory.amount)}</Text>
          <Text style={styles.focusSubtitle}>
            {focusedCategory.count} entries · {Math.round(focusedCategory.share * 100)}% of tracked spend · average{' '}
            {formatCurrency(focusedCategory.average)}
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(10, Math.round(focusedCategory.share * 100))}%` }]} />
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Category breakdown</Text>
        {categoryInsights.map((item) => {
          const Icon = getExpenseCategoryIcon(item.category);
          const active = item.category === focusedCategory?.category;
          return (
            <Pressable
              key={item.category}
              style={[styles.barCard, active && styles.barCardActive]}
              onPress={() => onSelectCategory(item.category)}
              accessibilityRole="button"
              accessibilityLabel={`${item.category}, ${formatCurrency(item.amount)}`}
            >
              <View style={styles.barHeader}>
                <View style={styles.barIcon}>
                  <Icon size={16} color={colors.light.cobalt} />
                </View>
                <View style={styles.barCopy}>
                  <Text style={styles.barTitle}>{item.category}</Text>
                  <Text style={styles.barMeta}>
                    {item.count} entries · average {formatCurrency(item.average)}
                  </Text>
                </View>
                <Text style={styles.barAmount}>{formatCurrency(item.amount)}</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.max(10, Math.round(item.share * 100))}%` }]} />
              </View>
            </Pressable>
          );
        })}
      </View>

      {personInsights.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Spend by person</Text>
          {personInsights.map((item) => (
            <View key={item.spentBy} style={styles.personRow}>
              <View style={styles.personCopy}>
                <Text style={styles.personTitle}>{item.spentBy}</Text>
                <Text style={styles.personMeta}>{item.count} entries</Text>
              </View>
              <View style={styles.personBarWrap}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.max(10, Math.round(item.share * 100))}%` },
                    ]}
                  />
                </View>
              </View>
              <Text style={styles.personAmount}>{formatCurrency(item.amount)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {topExpenses.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Largest entries</Text>
          {topExpenses.map((expense) => (
            <Pressable key={expense.id} style={styles.expenseCard} onPress={() => onSelectExpense(expense.id)} accessibilityRole="button" accessibilityLabel={`${expense.description || expense.category}, ${formatCurrency(expense.amount)}`}>
              <Text style={styles.expenseTitle} numberOfLines={1}>
                {expense.description || expense.category}
              </Text>
              <Text style={styles.expenseMeta}>
                {expense.spent_by_label} · {formatExpenseDate(expense.expense_date)}
              </Text>
              <Text style={styles.expenseAmount}>{formatCurrency(expense.amount)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: layout.contentBottomPadding,
    gap: spacing.xl,
  },
  tileRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
  },
  focusCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.xl,
    ...shadows.md,
  },
  focusEyebrow: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: colors.light.textMuted,
    marginBottom: spacing.sm,
  },
  focusTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h2,
    color: colors.light.textPrimary,
    marginBottom: 4,
  },
  focusAmount: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h1,
    color: colors.light.cobaltDeep,
    marginBottom: spacing.sm,
  },
  focusSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    lineHeight: 18,
    color: colors.light.textSecondary,
    marginBottom: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  barCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  barCardActive: {
    backgroundColor: colors.light.cobaltWash,
  },
  barHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  barIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barCopy: {
    flex: 1,
  },
  barTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  barMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  barAmount: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.light.canvas,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobalt,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  personCopy: {
    width: 78,
  },
  personTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
  },
  personMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  personBarWrap: {
    flex: 1,
  },
  personAmount: {
    width: 72,
    textAlign: 'right',
    fontFamily: fontFamily.bold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
  },
  expenseCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  expenseTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 4,
  },
  expenseMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
    marginBottom: spacing.sm,
  },
  expenseAmount: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
});
