import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '~/hooks/useAuth';
import { useUpdateTask, useDeleteTask } from '~/hooks/useTasks';
import { showSuccess, showError } from '~/utils/toast';
import { getTodayDateString } from '~/features/tasks/utils/dateHelpers';
import type { Task } from '~/types/models';

export function useTaskActions() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id;
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const handleToggleTask = useCallback(
    (task: Task) => {
      if (!userId) return;
      const newStatus = task.status === 'done' ? 'due' : 'done';
      const completedAt = newStatus === 'done' ? new Date().toISOString() : null;
      updateTask.mutate(
        { taskId: task.id, userId, updates: { status: newStatus, completed_at: completedAt } },
        {
          onSuccess: () => showSuccess(newStatus === 'done' ? 'Task completed' : 'Task reopened'),
          onError: () => showError('Failed to update task'),
        },
      );
    },
    [userId, updateTask],
  );

  const handleEditTask = useCallback(
    (task: Task) => {
      router.push({ pathname: '/modals/add-task', params: { taskId: task.id } });
    },
    [router],
  );

  const handleDeleteTask = useCallback(
    (task: Task) => {
      if (!userId) return;
      Alert.alert('Delete task?', task.description, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            deleteTask.mutate(
              { taskId: task.id, userId },
              {
                onSuccess: () => showSuccess('Task deleted'),
                onError: () => showError('Failed to delete task'),
              },
            ),
        },
      ]);
    },
    [userId, deleteTask],
  );

  const handleDailyReviewAction = useCallback(
    (task: Task, action: 'done' | 'today' | 'later' | 'drop') => {
      if (!userId) return;
      switch (action) {
        case 'done':
          updateTask.mutate({
            taskId: task.id,
            userId,
            updates: { status: 'done', completed_at: new Date().toISOString() },
          });
          break;
        case 'today':
          updateTask.mutate({
            taskId: task.id,
            userId,
            updates: { due_date: getTodayDateString() },
          });
          break;
        case 'later': {
          const d = new Date();
          d.setDate(d.getDate() + 2);
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          updateTask.mutate({
            taskId: task.id,
            userId,
            updates: { due_date: `${y}-${m}-${dd}` },
          });
          break;
        }
        case 'drop':
          updateTask.mutate({
            taskId: task.id,
            userId,
            updates: { status: 'cancelled' },
          });
          break;
      }
    },
    [userId, updateTask],
  );

  return {
    handleToggleTask,
    handleEditTask,
    handleDeleteTask,
    handleDailyReviewAction,
  };
}
