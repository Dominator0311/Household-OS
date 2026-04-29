import type { ExpenseWithPhotos } from '~/services/expenses';
import type {
  ExpenseCategoryInsight,
  ExpenseFilterOption,
  ExpenseListSection,
  ExpenseMonthOption,
  ExpenseOverviewSummary,
  ExpensePersonInsight,
  ExpenseReviewSignal,
  TimeFilter,
} from '~/features/expenses/types';
import {
  getMonthRange,
  getPreviousMonth,
  getPreviousWeekRange,
  getSectionTitle,
  getWeekRange,
  isInMonth,
  isInRange,
  isInWeek,
} from '~/features/expenses/utils/dateRanges';

export function getAvailableMonths(expenses: ExpenseWithPhotos[]): ExpenseMonthOption[] {
  const monthSet = new Set<string>();
  expenses.forEach((expense) => {
    const date = new Date(`${expense.expense_date}T00:00:00`);
    monthSet.add(`${date.getFullYear()}-${date.getMonth()}`);
  });

  const now = new Date();
  monthSet.add(`${now.getFullYear()}-${now.getMonth()}`);

  return Array.from(monthSet)
    .map((value) => {
      const [year, month] = value.split('-').map(Number);
      return { year, month };
    })
    .sort((a, b) => b.year - a.year || b.month - a.month);
}

export function getSpentByOptions(expenses: ExpenseWithPhotos[]): ExpenseFilterOption[] {
  const labels = new Set<string>();
  expenses.forEach((expense) => {
    if (expense.spent_by_label) labels.add(expense.spent_by_label);
  });
  return [
    { key: 'all', label: 'All' },
    ...Array.from(labels)
      .sort((a, b) => a.localeCompare(b))
      .map((label) => ({ key: label, label })),
  ];
}

export function filterExpensesByTime(expenses: ExpenseWithPhotos[], timeFilter: TimeFilter): ExpenseWithPhotos[] {
  if (timeFilter.mode === 'week') {
    return expenses.filter((expense) => isInWeek(expense.expense_date, timeFilter.weeksAgo));
  }
  if (timeFilter.mode === 'month') {
    return expenses.filter((expense) => isInMonth(expense.expense_date, timeFilter.year, timeFilter.month));
  }
  return expenses.filter((expense) => isInRange(expense.expense_date, timeFilter.from, timeFilter.to));
}

export function filterExpenses(
  expenses: ExpenseWithPhotos[],
  {
    categoryFilter,
    spentByFilter,
  }: {
    categoryFilter: string;
    spentByFilter: string;
  },
): ExpenseWithPhotos[] {
  return expenses.filter((expense) => {
    if (categoryFilter !== 'all' && expense.category !== categoryFilter) return false;
    if (spentByFilter !== 'all' && expense.spent_by_label !== spentByFilter) return false;
    return true;
  });
}

export function groupExpensesBySection(expenses: ExpenseWithPhotos[]): ExpenseListSection[] {
  const groups: Record<string, ExpenseWithPhotos[]> = {};
  expenses.forEach((expense) => {
    if (!groups[expense.expense_date]) groups[expense.expense_date] = [];
    groups[expense.expense_date].push(expense);
  });

  return Object.entries(groups)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, data]) => ({
      title: getSectionTitle(date),
      data,
    }));
}

function sumExpenses(expenses: ExpenseWithPhotos[]): number {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

export function getOverviewSummary(
  allExpenses: ExpenseWithPhotos[],
  timeFilteredExpenses: ExpenseWithPhotos[],
  timeFilter: TimeFilter,
): ExpenseOverviewSummary {
  const total = sumExpenses(timeFilteredExpenses);
  let comparisonTotal = 0;
  let hasComparison = false;

  if (timeFilter.mode === 'month') {
    const previous = getPreviousMonth(timeFilter.year, timeFilter.month);
    comparisonTotal = sumExpenses(
      allExpenses.filter((expense) => isInMonth(expense.expense_date, previous.year, previous.month)),
    );
    hasComparison = comparisonTotal > 0;
  } else if (timeFilter.mode === 'week') {
    const previousRange = getPreviousWeekRange(timeFilter.weeksAgo);
    comparisonTotal = sumExpenses(
      allExpenses.filter((expense) => {
        const date = new Date(`${expense.expense_date}T00:00:00`);
        return date >= previousRange.start && date <= previousRange.end;
      }),
    );
    hasComparison = comparisonTotal > 0;
  } else {
    const duration = Math.max(1, Math.round((timeFilter.to.getTime() - timeFilter.from.getTime()) / 86400000) + 1);
    const previousTo = new Date(timeFilter.from);
    previousTo.setDate(previousTo.getDate() - 1);
    previousTo.setHours(23, 59, 59, 999);
    const previousFrom = new Date(previousTo);
    previousFrom.setDate(previousTo.getDate() - duration + 1);
    previousFrom.setHours(0, 0, 0, 0);
    comparisonTotal = sumExpenses(
      allExpenses.filter((expense) => isInRange(expense.expense_date, previousFrom, previousTo)),
    );
    hasComparison = comparisonTotal > 0;
  }

  const byCategory: Record<string, number> = {};
  timeFilteredExpenses.forEach((expense) => {
    byCategory[expense.category] = (byCategory[expense.category] || 0) + expense.amount;
  });

  const topCategories = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([category, amount]) => ({ category, amount }));

  return {
    total,
    trend: hasComparison ? ((total - comparisonTotal) / comparisonTotal) * 100 : 0,
    hasComparison,
    pendingCount: timeFilteredExpenses.filter((expense) => expense.verification_status === 'pending').length,
    missingReceiptCount: timeFilteredExpenses.filter((expense) => !(expense.expense_photos?.length)).length,
    topCategories,
  };
}

export function getCategoryInsights(expenses: ExpenseWithPhotos[]): ExpenseCategoryInsight[] {
  const totals = new Map<string, { amount: number; count: number }>();
  expenses.forEach((expense) => {
    const prev = totals.get(expense.category) ?? { amount: 0, count: 0 };
    totals.set(expense.category, { amount: prev.amount + expense.amount, count: prev.count + 1 });
  });

  const totalAmount = Math.max(1, sumExpenses(expenses));
  return Array.from(totals.entries())
    .map(([category, value]) => ({
      category,
      amount: value.amount,
      count: value.count,
      share: value.amount / totalAmount,
      average: value.amount / value.count,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getPersonInsights(expenses: ExpenseWithPhotos[]): ExpensePersonInsight[] {
  const totals = new Map<string, { amount: number; count: number }>();
  expenses.forEach((expense) => {
    const prev = totals.get(expense.spent_by_label) ?? { amount: 0, count: 0 };
    totals.set(expense.spent_by_label, { amount: prev.amount + expense.amount, count: prev.count + 1 });
  });

  const totalAmount = Math.max(1, sumExpenses(expenses));
  return Array.from(totals.entries())
    .map(([spentBy, value]) => ({
      spentBy,
      amount: value.amount,
      count: value.count,
      share: value.amount / totalAmount,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getTopExpenses(expenses: ExpenseWithPhotos[], limit = 3): ExpenseWithPhotos[] {
  return expenses
    .slice()
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

export function getReviewSignals(expenses: ExpenseWithPhotos[], now: Date = new Date()): ExpenseReviewSignal[] {
  const pendingFuelCount = expenses.filter(
    (expense) => expense.category === 'Fuel' && expense.verification_status === 'pending',
  ).length;
  const missingReceiptCount = expenses.filter((expense) => !(expense.expense_photos?.length)).length;

  const monthRange = getMonthRange(now.getFullYear(), now.getMonth());
  const monthlyExpenses = expenses.filter((expense) => isInRange(expense.expense_date, monthRange.start, monthRange.end));
  const categoryInsights = getCategoryInsights(monthlyExpenses);
  const topCategory = categoryInsights[0];

  const signals: ExpenseReviewSignal[] = [];

  if (pendingFuelCount > 0) {
    signals.push({
      id: 'fuel-review',
      title: `${pendingFuelCount} fuel entr${pendingFuelCount === 1 ? 'y' : 'ies'} need review`,
      subtitle: 'Fuel claims and receipt checks are the fastest place to remove follow-up risk.',
      kind: 'warning',
      action: {
        label: 'Review fuel',
        targetMode: 'transactions',
        category: 'Fuel',
      },
    });
  }

  if (topCategory && topCategory.share > 0.35) {
    signals.push({
      id: 'top-category',
      title: `${topCategory.category} is leading household spend`,
      subtitle: `${Math.round(topCategory.share * 100)}% of spend sits in this category right now.`,
      kind: 'info',
      action: {
        label: 'Open insight',
        targetMode: 'insights',
        category: topCategory.category,
      },
    });
  }

  if (missingReceiptCount > 0) {
    signals.push({
      id: 'missing-receipts',
      title: `${missingReceiptCount} entr${missingReceiptCount === 1 ? 'y is' : 'ies are'} missing receipt proof`,
      subtitle: 'This is the best lightweight follow-up to tighten the ledger without changing the workflow.',
      kind: 'warning',
      action: {
        label: 'Review entries',
        targetMode: 'transactions',
      },
    });
  }

  return signals.slice(0, 3);
}
