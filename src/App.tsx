import { useCallback, useEffect, useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import type {
  ActiveView,
  NoteItem,
  ParsedTaskDraft,
  Task,
  TaskPriority,
  TaskStatus,
  VisualAsset,
  WorkspaceCategory,
  WorkspacePreferences,
  WorkspaceState,
} from './types';
import { buildSeedWorkspace } from './data/seedData';
import {
  addSubtask,
  createTaskFromDraft,
  generateId,
  moveTaskStatus,
  removeSubtask,
  sanitizeWorkspaceState,
  toDateKey,
  toggleSubtask,
  toggleTaskComplete,
} from './utils/workspaceLogic';
import { Sidebar } from './components/Sidebar';
import { TodayView } from './components/TodayView';
import { ProjectsView } from './components/ProjectsView';
import { WriterView } from './components/WriterView';
import { VisualsView } from './components/VisualsView';
import { InsightsView } from './components/InsightsView';
import { TaskDrawer } from './components/TaskDrawer';
import { NewTaskModal } from './components/NewTaskModal';
import { SettingsModal } from './components/SettingsModal';

const STORAGE_KEY = 'daypop_workspace_v1';

const VIEW_TITLES: Record<ActiveView, string> = {
  today: 'Today',
  projects: 'Projects',
  writer: 'Writer',
  visuals: 'Visuals',
  insights: 'Insights',
};

function loadInitialWorkspace(): WorkspaceState {
  const seed = buildSeedWorkspace();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    return sanitizeWorkspaceState(JSON.parse(raw), seed);
  } catch {
    return seed;
  }
}

export default function App() {
  const [state, setState] = useState<WorkspaceState>(() => loadInitialWorkspace());
  const [activeView, setActiveView] = useState<ActiveView>('today');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [newTaskDefaultStatus, setNewTaskDefaultStatus] = useState<TaskStatus | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string>(
    () => state.tasks.find((t) => t.status !== 'done')?.id ?? ''
  );
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  const todayKey = toDateKey(new Date());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [state]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedTaskId(null);
        setNewTaskDefaultStatus(null);
        setSettingsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const notify = useCallback((message: string) => {
    const id = Date.now();
    setToast({ message, id });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 3000);
  }, []);

  const handleCreateTask = (input: {
    title: string;
    notes: string;
    status: TaskStatus;
    priority: TaskPriority;
    category: WorkspaceCategory;
    estimateMinutes: number;
    dueDate: string;
  }) => {
    const nowIso = new Date().toISOString();
    const task: Task = {
      id: generateId('task'),
      ...input,
      subtasks: [],
      createdAt: nowIso,
      completedAt: input.status === 'done' ? nowIso : undefined,
    };
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    notify(`Added "${task.title}".`);
  };

  const handleAddDraftTasks = (drafts: ParsedTaskDraft[]) => {
    const nowIso = new Date().toISOString();
    const created = drafts.map((draft) =>
      createTaskFromDraft(draft, generateId('task'), nowIso)
    );
    setState((prev) => ({ ...prev, tasks: [...created, ...prev.tasks] }));
    notify(`Added ${created.length} ${created.length === 1 ? 'task' : 'tasks'} from your notes.`);
  };

  const handleUpdateTask = (id: string, patch: Partial<Task>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const handleMoveStatus = (id: string, status: TaskStatus) => {
    setState((prev) => ({
      ...prev,
      tasks: moveTaskStatus(prev.tasks, id, status, new Date().toISOString()),
    }));
  };

  const handleToggleComplete = (id: string) => {
    const target = state.tasks.find((t) => t.id === id);
    setState((prev) => ({
      ...prev,
      tasks: toggleTaskComplete(prev.tasks, id, new Date().toISOString()),
    }));
    if (target) {
      notify(target.status === 'done' ? `Reopened "${target.title}".` : `Completed "${target.title}".`);
    }
  };

  const handleDeleteTask = (id: string) => {
    const target = state.tasks.find((t) => t.id === id);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (target) notify(`Deleted "${target.title}".`);
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: toggleSubtask(prev.tasks, taskId, subtaskId),
    }));
  };

  const handleAddSubtask = (taskId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      tasks: addSubtask(prev.tasks, taskId, text, generateId('st')),
    }));
  };

  const handleRemoveSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: removeSubtask(prev.tasks, taskId, subtaskId),
    }));
  };

  const handleLogFocusSession = useCallback(
    (minutes: number, taskId?: string) => {
      const session = {
        id: generateId('fs'),
        taskId,
        minutes,
        completedAt: new Date().toISOString(),
        dateKey: toDateKey(new Date()),
      };
      setState((prev) => ({
        ...prev,
        focusSessions: [session, ...prev.focusSessions],
      }));
      notify(`Logged ${minutes} minutes of focus.`);
    },
    [notify]
  );

  const handleCreateNote = (): NoteItem => {
    const note: NoteItem = {
      id: generateId('note'),
      title: 'Untitled brief',
      content: '',
      category: 'strategy',
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    notify('Created a new note.');
    return note;
  };

  const handleUpdateNote = (id: string, patch: Partial<NoteItem>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      ),
    }));
  };

  const handleDeleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    notify('Note deleted.');
  };

  const handleSendActionsToTasks = (lines: string[], category: WorkspaceCategory) => {
    const nowIso = new Date().toISOString();
    const created: Task[] = lines.map((line) => ({
      id: generateId('task'),
      title: line.slice(0, 120),
      notes: 'Added from Writer action items.',
      status: 'todo',
      priority: 'medium',
      category,
      estimateMinutes: 25,
      dueDate: todayKey,
      subtasks: [],
      createdAt: nowIso,
    }));
    setState((prev) => ({ ...prev, tasks: [...created, ...prev.tasks] }));
    notify(`Sent ${created.length} action ${created.length === 1 ? 'item' : 'items'} to tasks.`);
  };

  const handleAddVisual = (asset: VisualAsset) => {
    setState((prev) => ({ ...prev, visuals: [asset, ...prev.visuals] }));
  };

  const handleDeleteVisual = (id: string) => {
    setState((prev) => ({
      ...prev,
      visuals: prev.visuals.filter((v) => v.id !== id),
    }));
    notify('Removed visual from moodboard.');
  };

  const handleSavePreferences = (patch: Partial<WorkspacePreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
    notify('Saved workspace settings.');
  };

  const handleResetWorkspace = () => {
    const fresh = buildSeedWorkspace();
    setState(fresh);
    setSelectedTaskId(null);
    setActiveFocusTaskId(fresh.tasks[0]?.id ?? '');
    notify('Workspace reset to starter data.');
  };

  const selectedTask = selectedTaskId
    ? state.tasks.find((t) => t.id === selectedTaskId) ?? null
    : null;
  const openTaskCount = state.tasks.filter((t) => t.status !== 'done').length;

  return (
    <div className="min-h-screen flex bg-[#F9FAFC] text-[#151828]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        openTaskCount={openTaskCount}
        noteCount={state.notes.length}
        preferences={state.preferences}
        onOpenSettings={() => setSettingsOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#D9DCE6] bg-[#F9FAFC]/95 px-4 sm:px-8 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D9DCE6] bg-white text-[#151828] hover:bg-[#EEF1F8] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#151828] truncate">
              {VIEW_TITLES[activeView]}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setNewTaskDefaultStatus('todo')}
            className={
              activeView === 'today'
                ? 'inline-flex items-center gap-1.5 rounded-xl border border-[#D9DCE6] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#151828] hover:border-[#151828] hover:bg-[#EEF1F8] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
                : 'tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFBE0B] px-4 py-2 text-xs sm:text-sm font-bold text-[#151828] whitespace-nowrap shrink-0 cursor-pointer'
            }
          >
            <Plus className="h-4 w-4" />
            <span>New task</span>
          </button>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-[1260px] w-full mx-auto">
          {activeView === 'today' && (
            <TodayView
              displayName={state.preferences.displayName}
              dailyFocusGoalMinutes={state.preferences.dailyFocusGoalMinutes}
              defaultSprintMinutes={state.preferences.defaultSprintMinutes}
              tasks={state.tasks}
              focusSessions={state.focusSessions}
              todayKey={todayKey}
              activeFocusTaskId={activeFocusTaskId}
              onChangeActiveFocusTask={setActiveFocusTaskId}
              onToggleComplete={handleToggleComplete}
              onSelectTask={setSelectedTaskId}
              onLogFocusSession={handleLogFocusSession}
              onAddDraftTasks={handleAddDraftTasks}
              onOpenNewTask={() => setNewTaskDefaultStatus('todo')}
            />
          )}

          {activeView === 'projects' && (
            <ProjectsView
              tasks={state.tasks}
              todayKey={todayKey}
              onSelectTask={setSelectedTaskId}
              onMoveStatus={handleMoveStatus}
              onToggleComplete={handleToggleComplete}
              onOpenNewTask={(defaultStatus = 'todo') => setNewTaskDefaultStatus(defaultStatus)}
            />
          )}

          {activeView === 'writer' && (
            <WriterView
              notes={state.notes}
              onCreateNote={handleCreateNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onSendActionsToTasks={handleSendActionsToTasks}
            />
          )}

          {activeView === 'visuals' && (
            <VisualsView
              visuals={state.visuals}
              onAddVisual={handleAddVisual}
              onDeleteVisual={handleDeleteVisual}
              onNotify={notify}
            />
          )}

          {activeView === 'insights' && (
            <InsightsView
              tasks={state.tasks}
              focusSessions={state.focusSessions}
              dailyFocusGoalMinutes={state.preferences.dailyFocusGoalMinutes}
              todayKey={todayKey}
            />
          )}
        </main>
      </div>

      {selectedTask && (
        <TaskDrawer
          task={selectedTask}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={handleUpdateTask}
          onMoveStatus={handleMoveStatus}
          onToggleSubtask={handleToggleSubtask}
          onAddSubtask={handleAddSubtask}
          onRemoveSubtask={handleRemoveSubtask}
          onDelete={handleDeleteTask}
          onNotify={notify}
        />
      )}

      {newTaskDefaultStatus !== null && (
        <NewTaskModal
          defaultDueDate={todayKey}
          defaultStatus={newTaskDefaultStatus}
          onClose={() => setNewTaskDefaultStatus(null)}
          onCreate={handleCreateTask}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          preferences={state.preferences}
          onSave={handleSavePreferences}
          onResetWorkspace={handleResetWorkspace}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border-2 border-[#151828] bg-[#151828] px-4 py-2.5 text-sm font-medium text-white shadow-[3px_3px_0_0_#FFBE0B]"
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
