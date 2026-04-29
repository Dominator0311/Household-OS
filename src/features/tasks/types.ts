import type { Habit, HabitCompletion } from '~/types/models';

export type TasksViewMode = 'today' | 'calendar';

export type TimeBucket =
  | 'overdue'
  | 'today'
  | 'tomorrow'
  | 'this_week'
  | 'later'
  | 'no_date';

export type FocusTimerConfig = {
  taskId: string;
  mode: 'focus' | 'short' | 'long';
  /** Epoch ms when the timer was started (null if not yet started) */
  startedAt: number | null;
  /** Seconds remaining when paused (null if running or not started) */
  pausedRemaining: number | null;
  ambient: string;
};

export type FocusTimerMode = FocusTimerConfig['mode'];

export const FOCUS_DURATIONS: Record<FocusTimerMode, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

export type HabitDayStatus = 1 | -1 | 0; // 1 = done, -1 = missed, 0 = upcoming/no data

export type HabitWithStats = Habit & {
  completions: HabitCompletion[];
  currentStreak: number;
  bestStreak: number;
  weekPercent: number;
  weekDots: HabitDayStatus[];
};

export type TaskCategory = 'work' | 'focus' | 'personal' | 'errand';
