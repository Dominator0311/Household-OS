import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '~/hooks/useAuth';
import { useExpenses, useCreateExpense, useUpdateExpense, useDeleteExpense } from '~/hooks/useExpenses';
import { useHouseholdMembers } from '~/hooks/useHouseholdMembers';
import { useVehicles } from '~/hooks/useVehicles';
import { uploadExpensePhoto } from '~/services/expenses';
import { showSuccess, showError } from '~/utils/toast';
import { formatLocalDateString } from '~/utils/date';
import type { Expense, Vehicle } from '~/types/models';

export function useExpenseForm() {
  const router = useRouter();
  const params = useLocalSearchParams<{ expenseId?: string }>();
  const isEdit = !!params.expenseId;

  const { activeHousehold, session } = useAuth();
  const householdId = activeHousehold?.id;
  const userId = session?.user?.id;

  const { data: expenses = [] } = useExpenses(householdId);
  const { data: members = [] } = useHouseholdMembers(householdId);
  const { data: vehicles = [] } = useVehicles(householdId);

  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  // ── Form state ──────────────────────────────────────────
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [spentBy, setSpentBy] = useState('');
  const [customSpentBy, setCustomSpentBy] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [vehicleId, setVehicleId] = useState('');
  const [litres, setLitres] = useState('');
  const [pumpName, setPumpName] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [touched, setTouched] = useState(false);

  const isFuel = category === 'Fuel';

  // Reset touched when category changes (touched starts false, so the mount-run is a no-op)
  useEffect(() => {
    setTouched(false);
  }, [category]);

  // ── Edit initialization ─────────────────────────────────
  const hasInit = useRef(false);
  useEffect(() => {
    if (hasInit.current) return;
    if (isEdit && params.expenseId) {
      const expense = expenses.find((e) => e.id === params.expenseId);
      if (expense && expense.created_by === userId) {
        hasInit.current = true;
        setAmount(String(expense.amount));
        setCategory(expense.category);
        setDescription(expense.description || '');
        setSpentBy(expense.spent_by_label);
        setExpenseDate(new Date(`${expense.expense_date}T00:00:00`));
        if (expense.vehicle_id) setVehicleId(expense.vehicle_id);
        if (expense.litres != null) setLitres(String(expense.litres));
        if (expense.pump_name) setPumpName(expense.pump_name);
      }
    }
  }, [isEdit, params.expenseId, expenses, userId]);

  // ── Derived values ──────────────────────────────────────
  const amountError = touched && !amount;
  const categoryError = touched && !category;
  const spentByError = touched && !spentBy && !customSpentBy;
  const customSpentByError = touched && spentBy === '__other__' && !customSpentBy;
  const vehicleError = touched && isFuel && vehicles.length > 0 && !vehicleId;
  const litresError = touched && isFuel && !litres;

  const spentByOptions = useMemo(
    () => [
      ...members.map((m) => ({ key: m.profile.full_name, label: m.profile.full_name })),
      { key: '__other__', label: 'Other' },
    ],
    [members],
  );

  const summaryText = useMemo(() => {
    const parts: string[] = [];
    if (category) parts.push(category);
    const payer = spentBy === '__other__' ? customSpentBy.trim() : spentBy.trim();
    if (payer) parts.push(payer);
    parts.push(
      expenseDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    );
    return parts.length ? parts.join(' · ') : 'Start with an amount and category';
  }, [category, customSpentBy, expenseDate, spentBy]);

  // ── Actions ─────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    const hasAmount = !!amount;
    const hasCategory = !!category;
    const hasSpentBy = !!spentBy && (spentBy !== '__other__' || !!customSpentBy);
    const fuelValid = !isFuel || (!!litres && (!(vehicles ?? []).length || !!vehicleId));

    if (!hasAmount || !hasCategory || !hasSpentBy || !fuelValid) {
      setTouched(true);
      setShakeKey((k) => k + 1);
      return;
    }
    if (!householdId || !userId) return;

    const spentByLabel = spentBy === '__other__' ? customSpentBy : spentBy;
    const parsedAmount = parseFloat(amount);
    const parsedLitres = isFuel && litres ? parseFloat(litres) : null;

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid number.');
      return;
    }
    if (isFuel && parsedLitres !== null && (isNaN(parsedLitres) || parsedLitres <= 0)) {
      Alert.alert('Invalid Litres', 'Please enter a valid number.');
      return;
    }

    const dateStr = formatLocalDateString(expenseDate);

    setSaving(true);
    try {
      const payload: Omit<Expense, 'id' | 'created_at' | 'updated_at'> = {
        household_id: householdId,
        created_by: userId,
        category,
        amount: parsedAmount,
        description: description.trim() || null,
        spent_by_label: spentByLabel.trim(),
        spent_by_profile_id: null,
        vehicle_id: isFuel && vehicleId ? vehicleId : null,
        odometer: null,
        litres: parsedLitres,
        pump_name: isFuel ? pumpName.trim() || null : null,
        location_text: null,
        lat: null,
        lng: null,
        verification_status: 'pending',
        is_selected_for_claim: false,
        expense_date: dateStr,
      };

      if (isEdit && params.expenseId) {
        const { household_id, created_by, ...updates } = payload;
        await updateExpense.mutateAsync({
          expenseId: params.expenseId,
          userId,
          updates,
        });
      } else {
        const created = await createExpense.mutateAsync(payload);
        if (photos.length > 0 && created?.id) {
          const results = await Promise.allSettled(
            photos.map((uri) => uploadExpensePhoto(householdId, created.id, uri)),
          );
          const failed = results.filter((r) => r.status === 'rejected').length;
          if (failed > 0) {
            Alert.alert('Photos', `${failed} photo(s) failed to upload. You can re-attach later.`);
          }
        }
      }
      showSuccess(isEdit ? 'Expense updated' : 'Expense saved');
      router.back();
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  }, [
    amount, category, spentBy, customSpentBy, isFuel, litres, vehicleId,
    vehicles, householdId, userId, description, expenseDate, pumpName,
    photos, isEdit, params.expenseId, createExpense, updateExpense, router,
  ]);

  const handleDelete = useCallback(() => {
    if (!params.expenseId) return;
    if (!userId) {
      showError('Please sign in again');
      return;
    }
    const expenseId = params.expenseId;
    Alert.alert('Delete Expense', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteExpense.mutate(
            { expenseId, userId },
            {
              onSuccess: () => {
                showSuccess('Expense deleted');
                router.back();
              },
              onError: () => showError('Failed to delete expense'),
            },
          );
        },
      },
    ]);
  }, [params.expenseId, userId, deleteExpense, router]);

  const goBack = useCallback(() => router.back(), [router]);
  const goToAddVehicle = useCallback(() => router.push('/modals/add-vehicle'), [router]);

  return {
    // Mode
    isEdit,
    // Form fields
    amount, setAmount,
    category, setCategory,
    description, setDescription,
    spentBy, setSpentBy,
    customSpentBy, setCustomSpentBy,
    expenseDate, setExpenseDate,
    showDatePicker, setShowDatePicker,
    vehicleId, setVehicleId,
    litres, setLitres,
    pumpName, setPumpName,
    photos, setPhotos,
    // Validation
    shakeKey,
    amountError,
    categoryError,
    spentByError,
    customSpentByError,
    vehicleError,
    litresError,
    // Derived
    isFuel,
    saving,
    summaryText,
    spentByOptions,
    vehicles: vehicles as Vehicle[],
    // Actions
    handleSave,
    handleDelete,
    goBack,
    goToAddVehicle,
  };
}
