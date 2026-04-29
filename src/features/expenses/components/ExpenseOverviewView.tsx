import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { AlertTriangle, ArrowRight, BarChart3, Plus, Receipt, TrendingDown, TrendingUp } from 'lucide-react-native';
import { GlassCard } from '~/components/ui/GlassCard';
import { SummaryTile } from '~/components/ui/SummaryTile';
import { StatusPill } from '~/components/ui/StatusPill';
import { colors, spacing, radii, fontSize, shadows, layout } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import { getExpenseCategoryIcon } from '~/utils/categoryIcons';
import { formatExpenseDate } from '~/features/expenses/utils/dateRanges';
import type { ExpenseWithPhotos } from '~/services/expenses';
import type { ExpenseOverviewSummary, ExpenseReviewSignal } from '~/features/expenses/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  timeLabel: string;
  summary: ExpenseOverviewSummary;
  signals: ExpenseReviewSignal[];
  totalEntries: number;
  recentExpenses: ExpenseWithPhotos[];
  onAddExpense: () => void;
  onOpenTransactions: () => void;
  onOpenInsights: () => void;
  onSignalPress: (signal: ExpenseReviewSignal) => void;
  onSelectExpense: (expenseId: string) => void;
};

function QuickActionCard({
  icon: Icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ComponentType<{ size: number; color: string }>;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[styles.quickAction, animatedStyle]}
      onPress={onPress}
      onPressIn={() => { scale.value = withSpring(0.97, { damping: 15, stiffness: 300 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 12, stiffness: 200 }); }}
    >
      <View style={styles.quickActionIcon}>
        <Icon size={16} color={colors.light.cobalt} />
      </View>
      <View style={styles.quickActionCopy}>
        <Text style={styles.quickActionTitle}>{title}</Text>
        <Text style={styles.quickActionSubtitle}>{subtitle}</Text>
      </View>
      <ArrowRight size={14} color={colors.light.textMuted} />
    </AnimatedPressable>
  );
}

const MemoQuickActionCard = React.memo(QuickActionCard);

export function ExpenseOverviewView({
  timeLabel,
  summary,
  signals,
  totalEntries,
  recentExpenses,
  onAddExpense,
  onOpenTransactions,
  onOpenInsights,
  onSignalPress,
  onSelectExpense,
}: Props) {
  const TrendIcon = summary.trend >= 0 ? TrendingUp : TrendingDown;
  const trendColor = summary.trend >= 0 ? colors.light.warning : colors.light.success;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <GlassCard style={styles.heroCard}>
        <Text style={styles.heroLabel}>{timeLabel}</Text>
        <Text style={styles.heroAmount}>{formatCurrency(summary.total)}</Text>

        {summary.hasComparison ? (
          <View style={styles.trendRow}>
            <TrendIcon size={14} color={trendColor} />
            <Text style={[styles.trendText, { color: trendColor }]}>
              {Math.abs(summary.trend).toFixed(0)}% {summary.trend >= 0 ? 'above' : 'below'} last period
            </Text>
          </View>
        ) : (
          <Text style={styles.heroSubtitle}>
            Start building your spend rhythm with consistent logging
          </Text>
        )}

        {summary.topCategories.length > 0 ? (
          <View style={styles.topCategoryList}>
            {summary.topCategories.map((item) => {
              const Icon = getExpenseCategoryIcon(item.category);
              return (
                <View key={item.category} style={styles.topCategoryRow}>
                  <View style={styles.categoryIcon}>
                    <Icon size={14} color={colors.light.cobalt} />
                  </View>
                  <Text style={styles.topCategoryLabel} numberOfLines={1}>
                    {item.category}
                  </Text>
                  <Text style={styles.topCategoryAmount}>{formatCurrency(item.amount)}</Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </GlassCard>

      <View style={styles.tileRow}>
        <SummaryTile icon={Receipt} label="Entries" value={String(totalEntries)} style={styles.tile} />
        <SummaryTile icon={AlertTriangle} label="Needs review" value={String(summary.pendingCount)} style={styles.tile} />
        <SummaryTile icon={TrendingUp} label="No receipt" value={String(summary.missingReceiptCount)} style={styles.tile} />
      </View>

      <View style={styles.quickGrid}>
        <MemoQuickActionCard icon={Plus} title="Add expense" subtitle="Capture a new spend entry" onPress={onAddExpense} />
        <MemoQuickActionCard icon={Receipt} title="Open ledger" subtitle="Browse transactions and receipts" onPress={onOpenTransactions} />
        <MemoQuickActionCard icon={BarChart3} title="See insights" subtitle="Category and spender breakdowns" onPress={onOpenInsights} />
      </View>

      {signals.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Signals</Text>
            <Text style={styles.sectionMeta}>Next actions</Text>
          </View>
          {signals.map((signal) => (
            <Pressable key={signal.id} style={styles.signalCard} onPress={() => onSignalPress(signal)} accessibilityRole="button" accessibilityLabel={signal.title}>
              <View style={styles.signalHeader}>
                <View style={[styles.signalDot, signal.kind === 'warning' && styles.signalDotWarning]} />
                <Text style={styles.signalTitle} numberOfLines={1}>{signal.title}</Text>
              </View>
              <Text style={styles.signalSubtitle}>{signal.subtitle}</Text>
              <Text style={styles.signalAction}>{signal.action.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {recentExpenses.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <Pressable onPress={onOpenTransactions} hitSlop={8}>
              <Text style={styles.sectionLink}>See all</Text>
            </Pressable>
          </View>
          {recentExpenses.map((expense) => {
            const Icon = getExpenseCategoryIcon(expense.category);
            return (
              <Pressable key={expense.id} style={styles.recentRow} onPress={() => onSelectExpense(expense.id)} accessibilityRole="button" accessibilityLabel={`${expense.description || expense.category}, ${formatCurrency(expense.amount)}`}>
                <View style={styles.recentIcon}>
                  <Icon size={16} color={colors.light.cobalt} />
                </View>
                <View style={styles.recentCopy}>
                  <Text style={styles.recentTitle} numberOfLines={1}>
                    {expense.description || expense.category}
                  </Text>
                  <Text style={styles.recentMeta}>
                    {expense.spent_by_label} · {formatExpenseDate(expense.expense_date)}
                  </Text>
                </View>
                <View style={styles.recentRight}>
                  <Text style={styles.recentAmount}>{formatCurrency(expense.amount)}</Text>
                  <StatusPill
                    label={expense.verification_status}
                    variant={expense.verification_status === 'verified' ? 'verified' : 'pending'}
                  />
                </View>
              </Pressable>
            );
          })}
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
  heroCard: {
    padding: spacing.xl,
  },
  heroLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.light.textMuted,
    marginBottom: spacing.sm,
  },
  heroAmount: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.display,
    color: colors.light.textPrimary,
    marginBottom: spacing.xs,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  trendText: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
  },
  heroSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    lineHeight: 20,
    color: colors.light.textSecondary,
  },
  topCategoryList: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  topCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categoryIcon: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCategoryLabel: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
  },
  topCategoryAmount: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textPrimary,
  },
  tileRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
  },
  quickGrid: {
    gap: spacing.sm,
  },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  quickActionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionCopy: {
    flex: 1,
  },
  quickActionTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  quickActionSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    lineHeight: 18,
    color: colors.light.textSecondary,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h3,
    color: colors.light.textPrimary,
  },
  sectionMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
  },
  sectionLink: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  signalCard: {
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  signalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  signalDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.light.info,
  },
  signalDotWarning: {
    backgroundColor: colors.light.warning,
  },
  signalTitle: {
    flex: 1,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  signalSubtitle: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    lineHeight: 18,
    color: colors.light.textSecondary,
    marginBottom: spacing.sm,
    marginLeft: spacing.xl,
  },
  signalAction: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.cobalt,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginLeft: spacing.xl,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.light.raised,
    borderRadius: radii.lg,
    ...shadows.md,
  },
  recentIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.light.cobaltWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentCopy: {
    flex: 1,
  },
  recentTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
    marginBottom: 2,
  },
  recentMeta: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  recentRight: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  recentAmount: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
});
