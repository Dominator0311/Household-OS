import type { ExpenseWithPhotos } from '~/services/expenses';

export type ExpenseMode = 'overview' | 'transactions' | 'insights';

export type TimeMode = 'week' | 'month' | 'custom';

export type TimeFilter =
  | { mode: 'week'; weeksAgo: number }
  | { mode: 'month'; year: number; month: number }
  | { mode: 'custom'; from: Date; to: Date };

export type ExpenseMonthOption = {
  year: number;
  month: number;
};

export type ExpenseFilterOption = {
  key: string;
  label: string;
};

export type ExpenseListSection = {
  title: string;
  data: ExpenseWithPhotos[];
};

export type ExpenseCategoryInsight = {
  category: string;
  amount: number;
  count: number;
  share: number;
  average: number;
};

export type ExpensePersonInsight = {
  spentBy: string;
  amount: number;
  count: number;
  share: number;
};

export type ExpenseOverviewSummary = {
  total: number;
  trend: number;
  hasComparison: boolean;
  pendingCount: number;
  missingReceiptCount: number;
  topCategories: Array<{ category: string; amount: number }>;
};

export type ExpenseReviewSignal = {
  id: string;
  title: string;
  subtitle: string;
  kind: 'warning' | 'info';
  action: {
    label: string;
    targetMode: ExpenseMode;
    category?: string;
    spentBy?: string;
  };
};
