import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '~/lib/storage';
import type { TasksViewMode, FocusTimerConfig } from '~/features/tasks/types';

type TasksUiState = {
  viewMode: TasksViewMode;
  focusQueue: string[];
  focusTimerConfig: FocusTimerConfig | null;
  dailyReviewDismissedDate: string | null;
  selectedCalendarDate: string;
  habitsExpanded: boolean;

  setViewMode: (mode: TasksViewMode) => void;
  addToFocusQueue: (taskId: string) => void;
  removeFromFocusQueue: (taskId: string) => void;
  clearFocusQueue: () => void;
  setTimerConfig: (config: FocusTimerConfig | null) => void;
  dismissDailyReview: (dateStr: string) => void;
  setCalendarDate: (dateStr: string) => void;
  toggleHabitsExpanded: () => void;
};

const todayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const useTasksUiStore = create<TasksUiState>()(
  persist(
    (set) => ({
      viewMode: 'today',
      focusQueue: [],
      focusTimerConfig: null,
      dailyReviewDismissedDate: null,
      selectedCalendarDate: todayStr(),
      habitsExpanded: false,

      setViewMode: (mode) => set({ viewMode: mode }),

      addToFocusQueue: (taskId) =>
        set((state) => {
          if (state.focusQueue.includes(taskId)) return state;
          if (state.focusQueue.length >= 4) return state;
          return { ...state, focusQueue: [...state.focusQueue, taskId] };
        }),

      removeFromFocusQueue: (taskId) =>
        set((state) => ({
          ...state,
          focusQueue: state.focusQueue.filter((id) => id !== taskId),
        })),

      clearFocusQueue: () => set({ focusQueue: [] }),

      setTimerConfig: (config) => set({ focusTimerConfig: config }),

      dismissDailyReview: (dateStr) =>
        set({ dailyReviewDismissedDate: dateStr }),

      setCalendarDate: (dateStr) => set({ selectedCalendarDate: dateStr }),

      toggleHabitsExpanded: () =>
        set((state) => ({ habitsExpanded: !state.habitsExpanded })),
    }),
    {
      name: 'tasks-ui-storage',
      storage: createJSONStorage(() => zustandStorage),
      // Only persist dailyReviewDismissedDate — everything else resets on mount
      partialize: (state) => ({
        dailyReviewDismissedDate: state.dailyReviewDismissedDate,
      }),
    },
  ),
);
