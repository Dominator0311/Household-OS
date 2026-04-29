import { useCallback, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import type { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useAuth } from '~/hooks/useAuth';
import { useDeleteExpense, useExpenses } from '~/hooks/useExpenses';
import { showError, showSuccess } from '~/utils/toast';
import {
  filterExpenses,
  filterExpensesByTime,
  getAvailableMonths,
  getCategoryInsights,
  getOverviewSummary,
  getPersonInsights,
  getReviewSignals,
  getSpentByOptions,
  getTopExpenses,
  groupExpensesBySection,
} from '~/features/expenses/selectors';
import { formatTimeFilterLabel, getWeekRange } from '~/features/expenses/utils/dateRanges';
import type { ExpenseMode, TimeFilter, TimeMode } from '~/features/expenses/types';
import type { ExpenseWithPhotos } from '~/services/expenses';

export function useExpenseWorkspace() {
  const router = useRouter();
  const { activeHousehold, session } = useAuth();
  const householdId = activeHousehold?.id;
  const userId = session?.user?.id;

  const { data: expenses = [], isLoading, isError, isRefetching, refetch } = useExpenses(householdId);
  const deleteExpense = useDeleteExpense();

  // ── Core state ──────────────────────────────────────────
  const [mode, setMode] = useState<ExpenseMode>('overview');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [spentByFilter, setSpentByFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>(() => {
    const now = new Date();
    return { mode: 'month', year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
  const [selectedInsightCategory, setSelectedInsightCategory] = useState<string | null>(null);

  // ── Time sheet state ────────────────────────────────────
  const [timeSheetOpen, setTimeSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<TimeMode>('month');
  const [sheetWeeksAgo, setSheetWeeksAgo] = useState(0);
  const [sheetMonth, setSheetMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [sheetFrom, setSheetFrom] = useState<Date | null>(null);
  const [sheetTo, setSheetTo] = useState<Date | null>(null);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  // ── Derived data ────────────────────────────────────────
  const timeFiltered = useMemo(
    () => filterExpensesByTime(expenses, timeFilter),
    [expenses, timeFilter],
  );
  const filtered = useMemo(
    () => filterExpenses(timeFiltered, { categoryFilter, spentByFilter }),
    [timeFiltered, categoryFilter, spentByFilter],
  );

  const sections = useMemo(() => groupExpensesBySection(filtered), [filtered]);
  const availableMonths = useMemo(() => getAvailableMonths(expenses), [expenses]);
  const spentByOptions = useMemo(() => getSpentByOptions(expenses), [expenses]);
  const overviewSummary = useMemo(
    () => getOverviewSummary(expenses, timeFiltered, timeFilter),
    [expenses, timeFiltered, timeFilter],
  );
  const reviewSignals = useMemo(() => getReviewSignals(timeFiltered), [timeFiltered]);
  const categoryInsights = useMemo(() => getCategoryInsights(timeFiltered), [timeFiltered]);
  const personInsights = useMemo(() => getPersonInsights(timeFiltered), [timeFiltered]);
  const topExpenses = useMemo(() => getTopExpenses(timeFiltered), [timeFiltered]);
  const recentExpenses = useMemo(() => timeFiltered.slice(0, 3), [timeFiltered]);

  const selectedExpense = useMemo(
    () => expenses.find((expense) => expense.id === selectedExpenseId) ?? null,
    [expenses, selectedExpenseId],
  );

  const timeLabel = useMemo(() => formatTimeFilterLabel(timeFilter), [timeFilter]);

  // ── Callbacks ───────────────────────────────────────────
  const openAddExpense = useCallback(() => {
    router.push('/modals/add-expense');
  }, [router]);

  const openTimeSheet = useCallback(() => {
    setSheetMode(timeFilter.mode);
    if (timeFilter.mode === 'week') {
      setSheetWeeksAgo(timeFilter.weeksAgo);
    } else if (timeFilter.mode === 'month') {
      setSheetMonth({ year: timeFilter.year, month: timeFilter.month });
    } else {
      setSheetFrom(timeFilter.from);
      setSheetTo(timeFilter.to);
    }
    setTimeSheetOpen(true);
  }, [timeFilter]);

  const applyTimeFilter = useCallback(() => {
    if (sheetMode === 'week') {
      setTimeFilter({ mode: 'week', weeksAgo: sheetWeeksAgo });
    } else if (sheetMode === 'month') {
      setTimeFilter({ mode: 'month', year: sheetMonth.year, month: sheetMonth.month });
    } else if (sheetFrom && sheetTo) {
      setTimeFilter({ mode: 'custom', from: sheetFrom, to: sheetTo });
    }
    setTimeSheetOpen(false);
  }, [sheetMode, sheetWeeksAgo, sheetMonth, sheetFrom, sheetTo]);

  const handleFromChange = useCallback((_: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowFromPicker(false);
    if (date) setSheetFrom(date);
  }, []);

  const handleToChange = useCallback((_: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setShowToPicker(false);
    if (date) setSheetTo(date);
  }, []);

  const handleDelete = useCallback(
    (expenseId: string) => {
      if (!userId) {
        showError('Please sign in again');
        return;
      }

      Alert.alert('Delete Expense', 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            deleteExpense.mutate(
              { expenseId, userId },
              {
                onSuccess: () => {
                  setSelectedExpenseId(null);
                  showSuccess('Expense deleted');
                },
                onError: () => showError('Failed to delete expense'),
              },
            ),
        },
      ]);
    },
    [deleteExpense, userId],
  );

  // Deps are empty because the body only calls useState setters (stable) and reads
  // from the `signal` argument. This is intentional — do not add captured variables.
  const handleSignalPress = useCallback(
    (signal: ReturnType<typeof getReviewSignals>[number]) => {
      setMode(signal.action.targetMode);
      if (signal.action.category) {
        setCategoryFilter(signal.action.category);
        setSelectedInsightCategory(signal.action.category);
      }
      if (signal.action.spentBy) setSpentByFilter(signal.action.spentBy);
    },
    [],
  );

  const handleModeChange = useCallback(
    (nextMode: ExpenseMode) => {
      setMode(nextMode);
      if (nextMode === 'insights') {
        setSelectedInsightCategory((prev) => prev ?? categoryInsights[0]?.category ?? null);
      }
    },
    [categoryInsights],
  );

  const handleEditExpense = useCallback(
    (expenseId: string) => {
      setSelectedExpenseId(null);
      router.push({ pathname: '/modals/add-expense', params: { expenseId } });
    },
    [router],
  );

  return {
    // Auth
    userId,
    // Query state
    isLoading,
    isError,
    isRefetching,
    refetch,
    expenses,
    // Mode
    mode,
    handleModeChange,
    // Filters
    categoryFilter,
    setCategoryFilter,
    spentByFilter,
    setSpentByFilter,
    spentByOptions,
    // Time
    timeLabel,
    timeFilter,
    // Derived data
    timeFiltered,
    sections,
    overviewSummary,
    reviewSignals,
    categoryInsights,
    personInsights,
    topExpenses,
    recentExpenses,
    availableMonths,
    // Selection
    selectedExpenseId,
    setSelectedExpenseId,
    selectedExpense,
    selectedInsightCategory,
    setSelectedInsightCategory,
    // Time sheet
    timeSheetOpen,
    setTimeSheetOpen,
    sheetMode,
    setSheetMode,
    sheetWeeksAgo,
    setSheetWeeksAgo,
    sheetMonth,
    setSheetMonth,
    sheetFrom,
    sheetTo,
    showFromPicker,
    setShowFromPicker,
    showToPicker,
    setShowToPicker,
    // Callbacks
    openAddExpense,
    openTimeSheet,
    applyTimeFilter,
    handleFromChange,
    handleToChange,
    handleDelete,
    handleSignalPress,
    handleEditExpense,
  };
}
