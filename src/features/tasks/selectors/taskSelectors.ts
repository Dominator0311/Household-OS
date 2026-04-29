import type { Task } from '~/types/models';
import type { TimeBucket } from '~/features/tasks/types';

// ── Date helpers (inline to avoid circular imports) ──

function getStartOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function getStartOfTomorrow(): Date {
  const d = getStartOfToday();
  d.setDate(d.getDate() + 1);
  return d;
}

function getEndOfThisWeek(): Date {
  const now = new Date();
  const day = now.getDay();
  const daysToSunday = day === 0 ? 0 : 7 - day;
  const end = new Date(now);
  end.setDate(now.getDate() + daysToSunday);
  end.setHours(23, 59, 59, 999);
  return end;
}

// ── Time bucketing ──

export function getTimeBucket(task: Task): TimeBucket {
  if (!task.due_date) return 'no_date';

  const dueDate = new Date(task.due_date + 'T00:00:00');
  const startOfToday = getStartOfToday();
  const startOfTomorrow = getStartOfTomorrow();
  const endOfTomorrow = new Date(startOfTomorrow);
  endOfTomorrow.setHours(23, 59, 59, 999);
  const endOfWeek = getEndOfThisWeek();

  // Don't mark completed/cancelled as overdue
  if (task.status !== 'due' && dueDate < startOfToday) return 'today';

  if (dueDate < startOfToday) return 'overdue';
  if (dueDate < startOfTomorrow) return 'today';
  if (dueDate <= endOfTomorrow) return 'tomorrow';
  if (dueDate <= endOfWeek) return 'this_week';
  return 'later';
}

const BUCKET_ORDER: TimeBucket[] = [
  'overdue', 'today', 'tomorrow', 'this_week', 'later', 'no_date',
];

const BUCKET_LABELS: Record<TimeBucket, string> = {
  overdue: 'Overdue',
  today: 'Today',
  tomorrow: 'Tomorrow',
  this_week: 'This Week',
  later: 'Upcoming',
  no_date: 'No Due Date',
};

type ViewFilter = 'all' | 'today' | 'this_week' | 'upcoming';

const VIEW_BUCKETS: Record<ViewFilter, TimeBucket[]> = {
  all: ['overdue', 'today', 'tomorrow', 'this_week', 'later', 'no_date'],
  today: ['overdue', 'today'],
  this_week: ['overdue', 'today', 'tomorrow', 'this_week'],
  upcoming: ['later'],
};

const PRIORITY_WEIGHT: Record<string, number> = {
  urgent: 0,
  important: 1,
  normal: 2,
};

export type BucketSection = {
  title: string;
  bucket: TimeBucket;
  data: Task[];
};

export function groupTasksByBucket(
  tasks: Task[],
  viewFilter: ViewFilter,
): BucketSection[] {
  const visibleBuckets = VIEW_BUCKETS[viewFilter];
  const bucketMap = new Map<TimeBucket, Task[]>();

  for (const task of tasks) {
    const bucket = getTimeBucket(task);
    if (!visibleBuckets.includes(bucket)) continue;
    const arr = bucketMap.get(bucket) ?? [];
    arr.push(task);
    bucketMap.set(bucket, arr);
  }

  return BUCKET_ORDER
    .filter((b) => bucketMap.has(b))
    .map((bucket) => {
      const items = bucketMap.get(bucket)!;
      // Undone first, then done; within each group sort by due_date then priority
      const undone = items
        .filter((t) => t.status === 'due')
        .sort((a, b) => {
          const da = a.due_date ?? '9999';
          const db = b.due_date ?? '9999';
          if (da !== db) return da.localeCompare(db);
          return (PRIORITY_WEIGHT[a.priority] ?? 2) - (PRIORITY_WEIGHT[b.priority] ?? 2);
        });
      const done = items.filter((t) => t.status !== 'due');
      return { title: BUCKET_LABELS[bucket], bucket, data: [...undone, ...done] };
    });
}

export function filterTasks(
  tasks: Task[],
  statusFilter: string,
  priorityFilter: string,
): Task[] {
  return tasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    return true;
  });
}

export function getTodayProgress(tasks: Task[]) {
  const todayTasks = tasks.filter((t) => getTimeBucket(t) === 'today');
  const doneCount = todayTasks.filter((t) => t.status === 'done').length;
  const totalCount = todayTasks.length;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  return { percent, doneCount, totalCount };
}

export function getDailyReviewTasks(tasks: Task[]): Task[] {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const y = yesterday.getFullYear();
  const m = String(yesterday.getMonth() + 1).padStart(2, '0');
  const d = String(yesterday.getDate()).padStart(2, '0');
  const yesterdayStr = `${y}-${m}-${d}`;

  return tasks
    .filter((t) => t.status === 'due' && t.due_date === yesterdayStr)
    .sort((a, b) => (PRIORITY_WEIGHT[a.priority] ?? 2) - (PRIORITY_WEIGHT[b.priority] ?? 2))
    .slice(0, 3);
}

export function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}
