import type { Task } from '~/types/models';
import type { TaskCategory } from '~/features/tasks/types';
import { colors } from '~/theme/tokens';

export type CalendarDayData = {
  date: string;
  weekday: string;
  dayNum: number;
  taskCount: number;
  dotColors: string[];
  isToday: boolean;
};

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const CATEGORY_COLORS: Record<TaskCategory, string> = {
  work: colors.light.cobalt,
  focus: colors.light.warning,
  personal: colors.light.success,
  errand: colors.light.info,
};

export function classifyTaskCategory(task: Task): TaskCategory {
  const tags = task.tags.map((t) => t.toLowerCase());
  if (tags.includes('#errand') || tags.includes('#grocery')) return 'errand';
  if (tags.includes('#deep-work') || tags.includes('#focus')) return 'focus';
  if (task.task_type === 'personal') return 'personal';
  return 'work';
}

export function getCalendarDayData(
  tasks: Task[],
  weekDates: string[],
): CalendarDayData[] {
  const today = todayStr();
  return weekDates.map((date) => {
    const dayTasks = tasks.filter(
      (t) => t.due_date === date && t.status === 'due',
    );
    const dotColors = dayTasks
      .slice(0, 3)
      .map((t) => CATEGORY_COLORS[classifyTaskCategory(t)]);
    const d = new Date(date + 'T00:00:00');
    return {
      date,
      weekday: WEEKDAY_LABELS[d.getDay()],
      dayNum: d.getDate(),
      taskCount: dayTasks.length,
      dotColors,
      isToday: date === today,
    };
  });
}

export type TimelineBlock = {
  task: Task;
  category: TaskCategory;
  startTime: string;
  color: string;
};

export function getTimelineBlocks(
  tasks: Task[],
  date: string,
): TimelineBlock[] {
  return tasks
    .filter((t) => t.due_date === date && t.due_time && t.status === 'due')
    .sort((a, b) => (a.due_time ?? '').localeCompare(b.due_time ?? ''))
    .map((task) => {
      const category = classifyTaskCategory(task);
      return {
        task,
        category,
        startTime: task.due_time!,
        color: CATEGORY_COLORS[category],
      };
    });
}
