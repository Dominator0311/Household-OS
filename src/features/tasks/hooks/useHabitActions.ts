import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '~/hooks/useAuth';
import { useCreateHabit, useDeleteHabit, useToggleCompletion } from '~/hooks/useHabits';
import { showSuccess, showError } from '~/utils/toast';
import type { Habit } from '~/types/models';

export function useHabitActions() {
  const { session, activeHousehold } = useAuth();
  const userId = session?.user?.id;
  const householdId = activeHousehold?.id;
  const createHabit = useCreateHabit();
  const deleteHabit = useDeleteHabit();
  const toggleCompletion = useToggleCompletion();

  const handleToggleHabit = useCallback(
    (habitId: string, date: string) => {
      toggleCompletion.mutate(
        { habitId, date },
        { onError: () => showError('Failed to update habit') },
      );
    },
    [toggleCompletion],
  );

  const handleCreateHabit = useCallback(
    (name: string) => {
      if (!userId || !householdId) return;
      createHabit.mutate(
        {
          household_id: householdId,
          created_by: userId,
          name,
          sort_order: 0,
          is_active: true,
        },
        {
          onSuccess: () => showSuccess(`"${name}" added`),
          onError: () => showError('Failed to create habit'),
        },
      );
    },
    [userId, householdId, createHabit],
  );

  const handleDeleteHabit = useCallback(
    (habit: Habit) => {
      if (!userId) return;
      Alert.alert('Delete habit?', `Remove "${habit.name}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            deleteHabit.mutate(
              { habitId: habit.id, userId },
              {
                onSuccess: () => showSuccess('Habit deleted'),
                onError: () => showError('Failed to delete habit'),
              },
            ),
        },
      ]);
    },
    [userId, deleteHabit],
  );

  return {
    handleToggleHabit,
    handleCreateHabit,
    handleDeleteHabit,
  };
}
