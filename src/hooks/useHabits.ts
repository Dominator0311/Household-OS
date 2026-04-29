import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as habitService from '~/services/habits';
import type { Habit, HabitCompletion } from '~/types/models';

export const habitKeys = {
  all: ['habits'] as const,
  list: (userId: string) => [...habitKeys.all, 'list', userId] as const,
  completions: (userId: string, from: string, to: string) =>
    [...habitKeys.all, 'completions', userId, from, to] as const,
};

export function useHabits(userId: string | undefined) {
  return useQuery<Habit[]>({
    queryKey: habitKeys.list(userId ?? ''),
    queryFn: () => habitService.getHabits(userId!),
    enabled: !!userId,
  });
}

export function useHabitCompletions(
  userId: string | undefined,
  from: string,
  to: string,
) {
  return useQuery<HabitCompletion[]>({
    queryKey: habitKeys.completions(userId ?? '', from, to),
    queryFn: () => habitService.getCompletions(userId!, from, to),
    enabled: !!userId && !!from && !!to,
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: habitService.createHabit,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: habitKeys.all, type: 'active' });
    },
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, userId }: { habitId: string; userId: string }) =>
      habitService.deleteHabit(habitId, userId),
    onMutate: async ({ habitId }) => {
      await qc.cancelQueries({ queryKey: habitKeys.all });
      const prev = qc.getQueriesData<Habit[]>({ queryKey: habitKeys.all });
      qc.setQueriesData<Habit[]>(
        { queryKey: habitKeys.all },
        (old) => old?.filter((h) => h.id !== habitId),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        for (const [key, data] of ctx.prev) {
          qc.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: habitKeys.all, type: 'active' });
    },
  });
}

export function useToggleCompletion() {
  const qc = useQueryClient();
  // Scope to completions queries only — habitKeys.all would also match the
  // habits list query and corrupt it (the list contains Habit[], not HabitCompletion[]).
  const completionsKeyPrefix = [...habitKeys.all, 'completions'] as const;

  return useMutation({
    mutationFn: ({ habitId, date }: { habitId: string; date: string }) =>
      habitService.toggleCompletion(habitId, date),
    retry: false,
    onMutate: async ({ habitId, date }) => {
      await qc.cancelQueries({ queryKey: completionsKeyPrefix });
      const prev = qc.getQueriesData<HabitCompletion[]>({
        queryKey: completionsKeyPrefix,
      });
      qc.setQueriesData<HabitCompletion[]>(
        { queryKey: completionsKeyPrefix },
        (old) => {
          if (!old) return old;
          const idx = old.findIndex(
            (c) => c.habit_id === habitId && c.completed_date === date,
          );
          if (idx >= 0) {
            return old.filter((_, i) => i !== idx);
          }
          return [
            ...old,
            {
              id: `optimistic-${Date.now()}`,
              habit_id: habitId,
              completed_date: date,
              created_by: '',
              created_at: new Date().toISOString(),
            },
          ];
        },
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        for (const [key, data] of ctx.prev) {
          qc.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: habitKeys.all, type: 'active' });
    },
  });
}
