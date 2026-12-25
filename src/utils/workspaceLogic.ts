import {
  CATEGORY_META,
  PRIORITY_META,
  type FocusSession,
  type NoteItem,
  type ParsedTaskDraft,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceCategory,
  type WorkspaceState,
} from '../types';

export type TaskSortKey = 'priority' | 'dueDate' | 'estimate' | 'recent';

export interface TaskFilterOptions {
  search?: string;
  category?: WorkspaceCategory | 'all';
  priority?: TaskPriority | 'all';
  status?: TaskStatus | 'all';
}

export interface TodayStats {
  totalTasks: number;
  completedToday: number;
  openCount: number;
  highPriorityOpen: number;
  focusMinutesToday: number;
  focusGoalPercent: number;
  streakDays: number;
}

export interface DailyMomentumPoint {
  dateKey: string;
  label: string;
  focusMinutes: number;
  completedTasks: number;
  isToday: boolean;
}

export interface CategoryBreakdownItem {
  category: WorkspaceCategory;
  label: string;
  color: string;
  taskCount: number;
  doneCount: number;
  estimatedMinutes: number;
  focusMinutes: number;
  sharePercent: number;
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

export function getWeekdayShort(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatDueDateLabel(dueDate: string, todayKey: string, isDone = false): string {
  if (dueDate === todayKey) return 'Today';
  if (dueDate === addDaysToKey(todayKey, 1)) return 'Tomorrow';
  if (dueDate === addDaysToKey(todayKey, -1)) return 'Yesterday';
  if (dueDate < todayKey && !isDone) return 'Overdue';
  const [y, m, d] = dueDate.split('-').map(Number);
  if (!y || !m || !d) return dueDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesHuman(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function filterTasks(tasks: Task[], options: TaskFilterOptions): Task[] {
  const query = (options.search ?? '').trim().toLowerCase();
  return tasks.filter((task) => {
    if (options.category && options.category !== 'all' && task.category !== options.category) {
      return false;
    }
    if (options.priority && options.priority !== 'all' && task.priority !== options.priority) {
      return false;
    }
    if (options.status && options.status !== 'all' && task.status !== options.status) {
      return false;
    }
    if (query) {
      const inTitle = task.title.toLowerCase().includes(query);
      const inNotes = task.notes.toLowerCase().includes(query);
      const inSubtasks = task.subtasks.some((st) => st.text.toLowerCase().includes(query));
      const inCategory = CATEGORY_META[task.category].label.toLowerCase().includes(query);
      if (!inTitle && !inNotes && !inSubtasks && !inCategory) {
        return false;
      }
    }
    return true;
  });
}

export function sortTasks(tasks: Task[], sortKey: TaskSortKey): Task[] {
  const copy = [...tasks];
  copy.sort((a, b) => {
    // Keep done items after open items when sorting by priority/dueDate
    if (sortKey !== 'recent') {
      if (a.status === 'done' && b.status !== 'done') return 1;
      if (b.status === 'done' && a.status !== 'done') return -1;
    }
    switch (sortKey) {
      case 'priority': {
        const rankDiff = PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
        if (rankDiff !== 0) return rankDiff;
        return a.dueDate.localeCompare(b.dueDate);
      }
      case 'dueDate': {
        const dateDiff = a.dueDate.localeCompare(b.dueDate);
        if (dateDiff !== 0) return dateDiff;
        return PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
      }
      case 'estimate':
        return a.estimateMinutes - b.estimateMinutes;
      case 'recent':
      default:
        return b.createdAt.localeCompare(a.createdAt);
    }
  });
  return copy;
}

export function getTodayQueue(
  tasks: Task[],
  todayKey: string,
  filter: 'all' | 'high' | 'focus' | 'done',
  search = ''
): Task[] {
  const base = filterTasks(tasks, { search });
  let scoped: Task[];
  switch (filter) {
    case 'high':
      scoped = base.filter((t) => t.status !== 'done' && t.priority === 'high');
      break;
    case 'focus':
      scoped = base.filter((t) => t.status === 'in_progress');
      break;
    case 'done':
      scoped = base.filter((t) => t.status === 'done');
      break;
    case 'all':
    default:
      scoped = base.filter((t) => {
        if (t.status === 'done') {
          return t.completedAt?.slice(0, 10) === todayKey;
        }
        return t.dueDate <= todayKey || t.status === 'in_progress' || t.priority === 'high';
      });
      break;
  }
  return sortTasks(scoped, 'priority');
}

export function moveTaskStatus(
  tasks: Task[],
  taskId: string,
  nextStatus: TaskStatus,
  nowIso: string
): Task[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      status: nextStatus,
      completedAt: nextStatus === 'done' ? task.completedAt ?? nowIso : undefined,
    };
  });
}

export function toggleTaskComplete(tasks: Task[], taskId: string, nowIso: string): Task[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    const nextDone = task.status !== 'done';
    return {
      ...task,
      status: nextDone ? 'done' : 'todo',
      completedAt: nextDone ? nowIso : undefined,
    };
  });
}

export function toggleSubtask(tasks: Task[], taskId: string, subtaskId: string): Task[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      subtasks: task.subtasks.map((st) =>
        st.id === subtaskId ? { ...st, done: !st.done } : st
      ),
    };
  });
}

export function addSubtask(
  tasks: Task[],
  taskId: string,
  text: string,
  subtaskId: string
): Task[] {
  const trimmed = text.trim();
  if (!trimmed) return tasks;
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      subtasks: [...task.subtasks, { id: subtaskId, text: trimmed, done: false }],
    };
  });
}

export function removeSubtask(tasks: Task[], taskId: string, subtaskId: string): Task[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return {
      ...task,
      subtasks: task.subtasks.filter((st) => st.id !== subtaskId),
    };
  });
}

export function computeStreakDays(
  tasks: Task[],
  focusSessions: FocusSession[],
  todayKey: string
): number {
  const activeDates = new Set<string>();
  for (const task of tasks) {
    if (task.status === 'done' && task.completedAt) {
      activeDates.add(task.completedAt.slice(0, 10));
    }
  }
  for (const session of focusSessions) {
    if (session.minutes > 0) {
      activeDates.add(session.dateKey);
    }
  }

  let streak = 0;
  let cursor = activeDates.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export function computeTodayStats(
  tasks: Task[],
  focusSessions: FocusSession[],
  todayKey: string,
  dailyFocusGoalMinutes: number
): TodayStats {
  const completedToday = tasks.filter(
    (t) => t.status === 'done' && t.completedAt?.slice(0, 10) === todayKey
  ).length;
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const highPriorityOpen = openTasks.filter((t) => t.priority === 'high').length;
  const focusMinutesToday = focusSessions
    .filter((s) => s.dateKey === todayKey)
    .reduce((sum, s) => sum + s.minutes, 0);
  const safeGoal = Math.max(15, dailyFocusGoalMinutes);
  const focusGoalPercent = Math.min(100, Math.round((focusMinutesToday / safeGoal) * 100));

  return {
    totalTasks: tasks.length,
    completedToday,
    openCount: openTasks.length,
    highPriorityOpen,
    focusMinutesToday,
    focusGoalPercent,
    streakDays: computeStreakDays(tasks, focusSessions, todayKey),
  };
}

export function computeWeeklyMomentum(
  tasks: Task[],
  focusSessions: FocusSession[],
  todayKey: string
): DailyMomentumPoint[] {
  const points: DailyMomentumPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = addDaysToKey(todayKey, offset);
    const focusMinutes = focusSessions
      .filter((s) => s.dateKey === dateKey)
      .reduce((sum, s) => sum + s.minutes, 0);
    const completedTasks = tasks.filter(
      (t) => t.status === 'done' && t.completedAt?.slice(0, 10) === dateKey
    ).length;
    points.push({
      dateKey,
      label: getWeekdayShort(dateKey),
      focusMinutes,
      completedTasks,
      isToday: offset === 0,
    });
  }
  return points;
}

export function computeCategoryBreakdown(
  tasks: Task[],
  focusSessions: FocusSession[]
): CategoryBreakdownItem[] {
  const taskCategoryMap = new Map<string, WorkspaceCategory>();
  for (const t of tasks) {
    taskCategoryMap.set(t.id, t.category);
  }

  const categories = Object.keys(CATEGORY_META) as WorkspaceCategory[];
  const totalTasks = Math.max(1, tasks.length);

  return categories.map((cat) => {
    const matching = tasks.filter((t) => t.category === cat);
    const doneCount = matching.filter((t) => t.status === 'done').length;
    const estimatedMinutes = matching.reduce((sum, t) => sum + t.estimateMinutes, 0);
    const focusMinutes = focusSessions
      .filter((s) => (s.taskId ? taskCategoryMap.get(s.taskId) === cat : false))
      .reduce((sum, s) => sum + s.minutes, 0);

    return {
      category: cat,
      label: CATEGORY_META[cat].label,
      color: CATEGORY_META[cat].color,
      taskCount: matching.length,
      doneCount,
      estimatedMinutes,
      focusMinutes,
      sharePercent: Math.round((matching.length / totalTasks) * 100),
    };
  });
}

export function validateTaskInput(input: {
  title: string;
  estimateMinutes: number;
  dueDate: string;
}): string | null {
  const title = input.title.trim();
  if (!title) return 'Please enter a task title.';
  if (title.length > 140) return 'Task title must be 140 characters or fewer.';
  if (!Number.isFinite(input.estimateMinutes) || input.estimateMinutes < 5 || input.estimateMinutes > 480) {
    return 'Time estimate must be between 5 and 480 minutes.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) {
    return 'Please choose a valid due date.';
  }
  return null;
}

export function validateNoteInput(title: string): string | null {
  if (!title.trim()) return 'Please give your note a title.';
  if (title.trim().length > 120) return 'Note title must be 120 characters or fewer.';
  return null;
}

export function validateVisualPrompt(prompt: string): string | null {
  const trimmed = prompt.trim();
  if (trimmed.length < 4) return 'Describe the visual you want in at least a few words.';
  if (trimmed.length > 400) return 'Please keep your prompt under 400 characters.';
  return null;
}

export function createTaskFromDraft(draft: ParsedTaskDraft, id: string, nowIso: string): Task {
  return {
    id,
    title: draft.title.trim(),
    notes: draft.notes.trim(),
    status: 'todo',
    priority: draft.priority,
    category: draft.category,
    estimateMinutes: Math.min(480, Math.max(5, Math.round(draft.estimateMinutes || 30))),
    dueDate: draft.dueDate,
    subtasks: [],
    createdAt: nowIso,
  };
}

export function filterAndSortNotes(notes: NoteItem[], search: string, category: WorkspaceCategory | 'all'): NoteItem[] {
  const query = search.trim().toLowerCase();
  return [...notes]
    .filter((note) => {
      if (category !== 'all' && note.category !== category) return false;
      if (query) {
        return (
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query) ||
          CATEGORY_META[note.category].label.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function extractActionLines(markdownOrText: string): string[] {
  return markdownOrText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^([-*•]|\d+\.|\[[ xX]?\])\s+/.test(line))
    .map((line) => line.replace(/^([-*•]|\d+\.|\[[ xX]?\])\s+/, '').replace(/^\[[ xX]?\]\s+/, '').trim())
    .filter((line) => line.length >= 4 && line.length <= 140);
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function sanitizeWorkspaceState(raw: unknown, fallback: WorkspaceState): WorkspaceState {
  if (!raw || typeof raw !== 'object') return fallback;
  const candidate = raw as Partial<WorkspaceState>;
  return {
    tasks: Array.isArray(candidate.tasks) ? candidate.tasks : fallback.tasks,
    notes: Array.isArray(candidate.notes) ? candidate.notes : fallback.notes,
    focusSessions: Array.isArray(candidate.focusSessions)
      ? candidate.focusSessions
      : fallback.focusSessions,
    visuals: Array.isArray(candidate.visuals) ? candidate.visuals : fallback.visuals,
    preferences:
      candidate.preferences && typeof candidate.preferences === 'object'
        ? {
            ...fallback.preferences,
            ...candidate.preferences,
          }
        : fallback.preferences,
  };
}
