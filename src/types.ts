export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type TaskPriority = 'high' | 'medium' | 'low';

export type WorkspaceCategory = 'strategy' | 'design' | 'build' | 'writing' | 'ops';

export type ActiveView = 'today' | 'projects' | 'writer' | 'visuals' | 'insights';

export type AspectRatio = '1:1' | '4:3' | '16:9';

export type WriteAssistAction = 'summarize' | 'action_items' | 'brighten' | 'expand';

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: WorkspaceCategory;
  estimateMinutes: number;
  dueDate: string; // YYYY-MM-DD
  subtasks: Subtask[];
  createdAt: string;
  completedAt?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: WorkspaceCategory;
  pinned: boolean;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  minutes: number;
  completedAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD
}

export interface VisualAsset {
  id: string;
  title: string;
  prompt: string;
  category: WorkspaceCategory;
  aspectRatio: AspectRatio;
  imageUrl: string;
  createdAt: string;
  source: 'starter' | 'generated';
}

export interface WorkspacePreferences {
  displayName: string;
  dailyFocusGoalMinutes: number;
  defaultSprintMinutes: 15 | 25 | 45;
  avatarUrl: string;
}

export interface ParsedTaskDraft {
  id: string;
  title: string;
  priority: TaskPriority;
  category: WorkspaceCategory;
  estimateMinutes: number;
  dueDate: string;
  notes: string;
  selected: boolean;
}

export interface WorkspaceState {
  tasks: Task[];
  notes: NoteItem[];
  focusSessions: FocusSession[];
  visuals: VisualAsset[];
  preferences: WorkspacePreferences;
}

export interface CategoryMeta {
  id: WorkspaceCategory;
  label: string;
  color: string;
  softBg: string;
  textColor: string;
}

export const CATEGORY_META: Record<WorkspaceCategory, CategoryMeta> = {
  strategy: {
    id: 'strategy',
    label: 'Strategy',
    color: '#E85D2A',
    softBg: '#FFF1EC',
    textColor: '#BD4216',
  },
  design: {
    id: 'design',
    label: 'Design',
    color: '#2243E8',
    softBg: '#EEF2FF',
    textColor: '#1A34BA',
  },
  build: {
    id: 'build',
    label: 'Build',
    color: '#00A878',
    softBg: '#E6F7F2',
    textColor: '#007352',
  },
  writing: {
    id: 'writing',
    label: 'Writing',
    color: '#E63963',
    softBg: '#FDECEF',
    textColor: '#B51F44',
  },
  ops: {
    id: 'ops',
    label: 'Ops',
    color: '#D99B00',
    softBg: '#FFF7DF',
    textColor: '#8C6200',
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { id: TaskPriority; label: string; rank: number; dotColor: string; textColor: string }
> = {
  high: {
    id: 'high',
    label: 'High',
    rank: 3,
    dotColor: '#E11D48',
    textColor: '#BE123C',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    rank: 2,
    dotColor: '#D99B00',
    textColor: '#9A6D00',
  },
  low: {
    id: 'low',
    label: 'Low',
    rank: 1,
    dotColor: '#64748B',
    textColor: '#475569',
  },
};

export const STATUS_META: Record<TaskStatus, { id: TaskStatus; label: string }> = {
  todo: { id: 'todo', label: 'To Do' },
  in_progress: { id: 'in_progress', label: 'In Progress' },
  done: { id: 'done', label: 'Done' },
};
