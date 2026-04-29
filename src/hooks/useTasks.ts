import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as taskService from '~/services/tasks';
import { Task } from '~/types/models';

export const taskKeys = {
  all: ['tasks'] as const,
  list: (userId: string) => [...taskKeys.all, 'list', userId] as const,
};

export function useTasks(userId: string | undefined) {
  return useQuery<Task[]>({
    queryKey: taskKeys.list(userId ?? ''),
    queryFn: () => taskService.getTasks(userId!),
    enabled: !!userId,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: taskService.createTask,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all, type: 'active' });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, userId, updates }: { taskId: string; userId: string; updates: Partial<Task> }) =>
      taskService.updateTask(taskId, userId, updates),
    onMutate: async ({ taskId, updates }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });

      const previousQueries = queryClient.getQueriesData<Task[]>({
        queryKey: taskKeys.all,
      });

      queryClient.setQueriesData<Task[]>(
        { queryKey: taskKeys.all },
        (old) => {
          if (!old) return old;
          return old.map((t) =>
            t.id === taskId ? { ...t, ...updates } : t
          );
        },
      );

      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all, type: 'active' });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, userId }: { taskId: string; userId: string }) =>
      taskService.deleteTask(taskId, userId),
    onMutate: async ({ taskId }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });

      const previousQueries = queryClient.getQueriesData<Task[]>({
        queryKey: taskKeys.all,
      });

      queryClient.setQueriesData<Task[]>(
        { queryKey: taskKeys.all },
        (old) => {
          if (!old) return old;
          return old.filter((t) => t.id !== taskId);
        },
      );

      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all, type: 'active' });
    },
  });
}
