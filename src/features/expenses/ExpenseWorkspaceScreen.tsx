import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Plus, Calendar, Pencil, Trash2, Clock } from 'lucide-react-native';
import { BottomSheetModal, SheetScrollView, PillButton } from '~/components/ui';
import { StatusPill } from '~/components/ui/StatusPill';
import { EmptyState } from '~/components/ui/EmptyState';
import { SignedExpensePhoto } from '~/components/expense/SignedExpensePhoto';
import { colors, spacing, radii, fontSize, layout, shadows } from '~/theme/tokens';
import { fontFamily } from '~/theme/fonts';
import { formatCurrency } from '~/utils/currency';
import { ExpenseInsightsView } from '~/features/expenses/components/ExpenseInsightsView';
import { ExpenseModeSwitcher } from '~/features/expenses/components/ExpenseModeSwitcher';
import { ExpenseOverviewView } from '~/features/expenses/components/ExpenseOverviewView';
import { ExpenseTransactionsView } from '~/features/expenses/components/ExpenseTransactionsView';
import {
  formatExpenseDate,
  formatLoggedDate,
  formatShortDate,
  formatWeekLabel,
  getWeekRange,
  MONTH_NAMES,
} from '~/features/expenses/utils/dateRanges';
import type { TimeMode } from '~/features/expenses/types';
import { useExpenseWorkspace } from '~/features/expenses/useExpenseWorkspace';

function ExpenseWorkspaceScreen() {
  const w = useExpenseWorkspace();

  const detailTitle = w.selectedExpense?.description || w.selectedExpense?.category || 'Expense details';

  if (!w.isLoading && !w.expenses.length && !w.isError) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Expenses</Text>
        <ExpenseModeSwitcher mode={w.mode} onChange={w.handleModeChange} />
        <EmptyState
          icon={Calendar}
          title="No expenses yet"
          subtitle="Start by adding the first household expense. You can add receipts, fuel details, and track who spent it."
          actionLabel="Add expense"
          onAction={w.openAddExpense}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Expenses</Text>
      <ExpenseModeSwitcher mode={w.mode} onChange={w.handleModeChange} />

      {w.mode === 'overview' ? (
        <ExpenseOverviewView
          timeLabel={w.timeLabel}
          summary={w.overviewSummary}
          signals={w.reviewSignals}
          totalEntries={w.timeFiltered.length}
          recentExpenses={w.recentExpenses}
          onAddExpense={w.openAddExpense}
          onOpenTransactions={() => w.handleModeChange('transactions')}
          onOpenInsights={() => w.handleModeChange('insights')}
          onSignalPress={w.handleSignalPress}
          onSelectExpense={w.setSelectedExpenseId}
        />
      ) : null}

      {w.mode === 'transactions' ? (
        <ExpenseTransactionsView
          sections={w.sections}
          isLoading={w.isLoading}
          isError={w.isError}
          isRefetching={w.isRefetching}
          onRefresh={w.refetch}
          categoryFilter={w.categoryFilter}
          onCategoryChange={w.setCategoryFilter}
          spentByFilter={w.spentByFilter}
          spentByOptions={w.spentByOptions}
          onSpentByChange={w.setSpentByFilter}
          timeLabel={w.timeLabel}
          onPressTimeFilter={w.openTimeSheet}
          onAddExpense={w.openAddExpense}
          onSelectExpense={w.setSelectedExpenseId}
        />
      ) : null}

      {w.mode === 'insights' ? (
        <ExpenseInsightsView
          total={w.overviewSummary.total}
          categoryInsights={w.categoryInsights}
          personInsights={w.personInsights}
          topExpenses={w.topExpenses}
          selectedCategory={w.selectedInsightCategory}
          onSelectCategory={w.setSelectedInsightCategory}
          onSelectExpense={w.setSelectedExpenseId}
        />
      ) : null}

      <Pressable style={styles.fab} onPress={w.openAddExpense} accessibilityLabel="Add expense">
        <Plus size={24} color={colors.light.raised} />
      </Pressable>

      <BottomSheetModal
        isOpen={!!w.selectedExpense}
        onClose={() => w.setSelectedExpenseId(null)}
        title={detailTitle}
        snapPoints={['62%']}
      >
        {w.selectedExpense ? (
          <SheetScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.detailAmount}>{formatCurrency(w.selectedExpense.amount)}</Text>

            <View style={styles.detailBadgeRow}>
              <StatusPill label={w.selectedExpense.category} variant="muted" size="md" />
              <StatusPill
                label={w.selectedExpense.verification_status}
                variant={w.selectedExpense.verification_status === 'verified' ? 'verified' : w.selectedExpense.verification_status === 'claimed' ? 'claimed' : 'pending'}
                size="md"
              />
            </View>

            <View style={styles.detailRow}>
              <Calendar size={14} color={colors.light.textMuted} />
              <Text style={styles.detailMetaText}>{formatExpenseDate(w.selectedExpense.expense_date)}</Text>
              <Text style={styles.detailMetaDivider}>·</Text>
              <Clock size={14} color={colors.light.textMuted} />
              <Text style={styles.detailMetaText}>Logged {formatLoggedDate(w.selectedExpense.created_at)}</Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Spent by</Text>
              <Text style={styles.detailValue}>{w.selectedExpense.spent_by_label}</Text>
            </View>

            {w.selectedExpense.description ? (
              <View style={styles.detailCard}>
                <Text style={styles.detailLabel}>Notes</Text>
                <Text style={styles.detailValue}>{w.selectedExpense.description}</Text>
              </View>
            ) : null}

            {w.selectedExpense.category === 'Fuel' ? (
              <View style={styles.detailCard}>
                <Text style={styles.detailLabel}>Fuel details</Text>
                <Text style={styles.detailValue}>
                  {w.selectedExpense.vehicle_id ? 'Vehicle linked' : 'Vehicle not linked'}
                  {w.selectedExpense.litres != null ? ` · ${w.selectedExpense.litres} L` : ''}
                  {w.selectedExpense.pump_name ? ` · ${w.selectedExpense.pump_name}` : ''}
                </Text>
              </View>
            ) : null}

            {w.selectedExpense.expense_photos?.length ? (
              <View style={styles.detailCard}>
                <Text style={styles.detailLabel}>Receipts</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
                  {w.selectedExpense.expense_photos.map((photo) => (
                    <SignedExpensePhoto key={photo.id} path={photo.storage_path} style={styles.photoThumb} />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {w.selectedExpense.created_by === w.userId ? (
              <View style={styles.actionRow}>
                <Pressable style={styles.actionButton} onPress={() => w.handleEditExpense(w.selectedExpense!.id)}>
                  <Pencil size={14} color={colors.light.cobalt} />
                  <Text style={styles.actionLabel}>Edit</Text>
                </Pressable>
                <Pressable style={[styles.actionButton, styles.actionButtonDanger]} onPress={() => w.handleDelete(w.selectedExpense!.id)}>
                  <Trash2 size={14} color={colors.light.danger} />
                  <Text style={[styles.actionLabel, { color: colors.light.danger }]}>Delete</Text>
                </Pressable>
              </View>
            ) : null}
          </SheetScrollView>
        ) : null}
      </BottomSheetModal>

      <BottomSheetModal
        isOpen={w.timeSheetOpen}
        onClose={() => w.setTimeSheetOpen(false)}
        title="Filter by Time"
        snapPoints={['58%']}
      >
        <View style={styles.sheetSplit}>
          <View style={styles.sheetLeft}>
            {(['week', 'month', 'custom'] as TimeMode[]).map((item) => {
              const active = w.sheetMode === item;
              return (
                <Pressable
                  key={item}
                  style={[styles.modeItem, active && styles.modeItemActive]}
                  onPress={() => w.setSheetMode(item)}
                >
                  <Text style={[styles.modeItemText, active && styles.modeItemTextActive]}>
                    {item === 'week' ? 'Weekly' : item === 'month' ? 'Monthly' : 'Custom'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sheetRight}>
            {w.sheetMode === 'week' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                {[0, 1, 2, 3].map((weeksAgo) => {
                  const active = w.sheetWeeksAgo === weeksAgo;
                  return (
                    <Pressable
                      key={weeksAgo}
                      style={[styles.subOption, active && styles.subOptionActive]}
                      onPress={() => w.setSheetWeeksAgo(weeksAgo)}
                    >
                      <Text style={[styles.subOptionText, active && styles.subOptionTextActive]}>
                        {formatWeekLabel(weeksAgo)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {w.sheetMode === 'month' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                {w.availableMonths.map((item) => {
                  const active = item.year === w.sheetMonth.year && item.month === w.sheetMonth.month;
                  return (
                    <Pressable
                      key={`${item.year}-${item.month}`}
                      style={[styles.subOption, active && styles.subOptionActive]}
                      onPress={() => w.setSheetMonth(item)}
                    >
                      <Text style={[styles.subOptionText, active && styles.subOptionTextActive]}>
                        {MONTH_NAMES[item.month]} {item.year}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {w.sheetMode === 'custom' ? (
              <View style={styles.customRange}>
                <View style={styles.datePickerRow}>
                  <Text style={styles.datePickerLabel}>From</Text>
                  {Platform.OS === 'ios' ? (
                    <DateTimePicker
                      value={w.sheetFrom ?? getWeekRange(0).start}
                      mode="date"
                      display="compact"
                      onChange={w.handleFromChange}
                      maximumDate={w.sheetTo ?? new Date()}
                    />
                  ) : (
                    <>
                      <Pressable style={styles.androidDateBtn} onPress={() => w.setShowFromPicker(true)}>
                        <Text style={styles.androidDateText}>
                          {w.sheetFrom ? formatShortDate(w.sheetFrom) : 'Select'}
                        </Text>
                      </Pressable>
                      {w.showFromPicker ? (
                        <DateTimePicker
                          value={w.sheetFrom ?? new Date()}
                          mode="date"
                          onChange={w.handleFromChange}
                          maximumDate={w.sheetTo ?? new Date()}
                        />
                      ) : null}
                    </>
                  )}
                </View>

                <View style={styles.datePickerRow}>
                  <Text style={styles.datePickerLabel}>To</Text>
                  {Platform.OS === 'ios' ? (
                    <DateTimePicker
                      value={w.sheetTo ?? new Date()}
                      mode="date"
                      display="compact"
                      onChange={w.handleToChange}
                      minimumDate={w.sheetFrom ?? undefined}
                      maximumDate={new Date()}
                    />
                  ) : (
                    <>
                      <Pressable style={styles.androidDateBtn} onPress={() => w.setShowToPicker(true)}>
                        <Text style={styles.androidDateText}>
                          {w.sheetTo ? formatShortDate(w.sheetTo) : 'Select'}
                        </Text>
                      </Pressable>
                      {w.showToPicker ? (
                        <DateTimePicker
                          value={w.sheetTo ?? new Date()}
                          mode="date"
                          onChange={w.handleToChange}
                          minimumDate={w.sheetFrom ?? undefined}
                          maximumDate={new Date()}
                        />
                      ) : null}
                    </>
                  )}
                </View>
              </View>
            ) : null}
          </View>
        </View>

        <PillButton
          title="Apply"
          onPress={w.applyTimeFilter}
          disabled={w.sheetMode === 'custom' && (!w.sheetFrom || !w.sheetTo)}
        />
      </BottomSheetModal>
    </SafeAreaView>
  );
}

export default ExpenseWorkspaceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.canvas,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h1,
    color: colors.light.textPrimary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  fab: {
    position: 'absolute',
    right: layout.fabRight,
    bottom: layout.fabBottom,
    width: layout.fabSize,
    height: layout.fabSize,
    borderRadius: layout.fabSize / 2,
    backgroundColor: colors.light.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  detailContent: {
    gap: spacing.md,
    paddingBottom: spacing['4xl'],
  },
  detailAmount: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.h1,
    color: colors.light.textPrimary,
  },
  detailBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  detailMetaText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textSecondary,
  },
  detailMetaDivider: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.bodySecondary,
    color: colors.light.textMuted,
  },
  detailCard: {
    backgroundColor: colors.light.canvas,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  detailLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    color: colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  detailValue: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    lineHeight: 20,
    color: colors.light.textPrimary,
  },
  photoRow: {
    gap: spacing.sm,
  },
  photoThumb: {
    width: 88,
    height: 88,
    borderRadius: radii.md,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.md,
    backgroundColor: colors.light.raised,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    ...shadows.sm,
  },
  actionButtonDanger: {
    backgroundColor: colors.light.dangerWash,
  },
  actionLabel: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.bodySecondary,
    color: colors.light.cobalt,
  },
  sheetSplit: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sheetLeft: {
    width: 104,
    gap: spacing.xs,
  },
  sheetRight: {
    flex: 1,
  },
  modeItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
  },
  modeItemActive: {
    backgroundColor: colors.light.cobaltWash,
  },
  modeItemText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textSecondary,
  },
  modeItemTextActive: {
    fontFamily: fontFamily.semibold,
    color: colors.light.cobalt,
  },
  subOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.xs,
  },
  subOptionActive: {
    backgroundColor: colors.light.cobalt,
  },
  subOptionText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  subOptionTextActive: {
    color: colors.light.raised,
    fontFamily: fontFamily.semibold,
  },
  customRange: {
    gap: spacing.md,
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  datePickerLabel: {
    width: 48,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
  androidDateBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.light.canvas,
    borderWidth: 1,
    borderColor: colors.light.border,
  },
  androidDateText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
    color: colors.light.textPrimary,
  },
});
