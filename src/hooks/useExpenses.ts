import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as expenseService from '~/services/expenses';
import { Expense } from '~/types/models';

export const expenseKeys = {
  all: ['expenses'] as const,
  list: (householdId: string) => [...expenseKeys.all, 'list', householdId] as const,
};

export function useExpenses(householdId: string | undefined) {
  return useQuery({
    queryKey: expenseKeys.list(householdId!),
    queryFn: () => expenseService.getExpenses(householdId!),
    enabled: !!householdId,
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: expenseService.createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all, type: 'active' });
    },
  });
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ expenseId, userId, updates }: { expenseId: string; userId: string; updates: Partial<Expense> }) =>
      expenseService.updateExpense(expenseId, userId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all, type: 'active' });
    },
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ expenseId, userId }: { expenseId: string; userId: string }) =>
      expenseService.deleteExpense(expenseId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.all, type: 'active' });
    },
  });
}
