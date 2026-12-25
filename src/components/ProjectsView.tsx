import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react';
import {
  CATEGORY_META,
  PRIORITY_META,
  STATUS_META,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceCategory,
} from '../types';
import {
  filterTasks,
  formatDueDateLabel,
  formatMinutesHuman,
  sortTasks,
  type TaskSortKey,
} from '../utils/workspaceLogic';

interface ProjectsViewProps {
  tasks: Task[];
  todayKey: string;
  onSelectTask: (id: string) => void;
  onMoveStatus: (id: string, status: TaskStatus) => void;
  onToggleComplete: (id: string) => void;
  onOpenNewTask: (defaultStatus?: TaskStatus) => void;
}

const COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'done'];
const COLUMN_ACCENTS: Record<TaskStatus, string> = {
  todo: '#2243E8',
  in_progress: '#FFBE0B',
  done: '#00A878',
};

export function ProjectsView({
  tasks,
  todayKey,
  onSelectTask,
  onMoveStatus,
  onToggleComplete,
  onOpenNewTask,
}: ProjectsViewProps) {
  const [layout, setLayout] = useState<'board' | 'list'>('board');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<WorkspaceCategory | 'all'>('all');
  const [priority, setPriority] = useState<TaskPriority | 'all'>('all');
  const [sortBy, setSortBy] = useState<TaskSortKey>('priority');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const filtered = sortTasks(
    filterTasks(tasks, { search, category, priority }),
    sortBy
  );

  const hasFilters = Boolean(search.trim()) || category !== 'all' || priority !== 'all';

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#D9DCE6] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7488]" />
            <label htmlFor="projects-search" className="sr-only">
              Search tasks
            </label>
            <input
              id="projects-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-52 rounded-xl border border-[#D9DCE6] bg-white pl-9 pr-3 py-2 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          <label htmlFor="projects-category" className="sr-only">
            Filter by area
          </label>
          <select
            id="projects-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as WorkspaceCategory | 'all')}
            className="rounded-xl border border-[#D9DCE6] bg-white px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
          >
            <option value="all">All areas</option>
            {(Object.keys(CATEGORY_META) as WorkspaceCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>

          <label htmlFor="projects-priority" className="sr-only">
            Filter by priority
          </label>
          <select
            id="projects-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority | 'all')}
            className="rounded-xl border border-[#D9DCE6] bg-white px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          {layout === 'list' && (
            <>
              <label htmlFor="projects-sort" className="sr-only">
                Sort tasks
              </label>
              <select
                id="projects-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TaskSortKey)}
                className="rounded-xl border border-[#D9DCE6] bg-white px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                <option value="priority">Sort: Priority</option>
                <option value="dueDate">Sort: Due date</option>
                <option value="estimate">Sort: Shortest first</option>
                <option value="recent">Sort: Newest</option>
              </select>
            </>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('all');
                setPriority('all');
              }}
              className="text-xs font-bold text-[#2243E8] hover:underline cursor-pointer whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Project layout view"
          className="flex items-center gap-1 rounded-xl bg-[#EEF1F8] p-1 self-start xl:self-auto"
        >
          <button
            type="button"
            onClick={() => setLayout('board')}
            aria-pressed={layout === 'board'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              layout === 'board' ? 'bg-[#151828] text-white' : 'text-[#4E5468] hover:text-[#151828]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Board</span>
          </button>
          <button
            type="button"
            onClick={() => setLayout('list')}
            aria-pressed={layout === 'list'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              layout === 'list' ? 'bg-[#151828] text-white' : 'text-[#4E5468] hover:text-[#151828]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>List</span>
          </button>
        </div>
      </section>

      {layout === 'board' ? (
        <section
          aria-label="Kanban board"
          className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start"
        >
          {COLUMNS.map((status, colIndex) => {
            const items = filtered.filter((t) => t.status === status);
            const isOver = dragOverCol === status;

            return (
              <div
                key={status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(status);
                }}
                onDragLeave={() => setDragOverCol((curr) => (curr === status ? null : curr))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || draggedId;
                  if (id) onMoveStatus(id, status);
                  setDraggedId(null);
                  setDragOverCol(null);
                }}
                className={`rounded-2xl border p-4 transition-colors min-h-[280px] ${
                  isOver
                    ? 'border-[#151828] bg-[#EEF1F8]'
                    : 'border-[#D9DCE6] bg-[#F2F4F9]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4 px-1">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-sm border border-[#151828] shrink-0"
                      style={{ backgroundColor: COLUMN_ACCENTS[status] }}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-base font-bold text-[#151828]">
                      {STATUS_META[status].label}
                    </h2>
                    <span className="text-xs font-semibold text-[#4E5468] tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenNewTask(status)}
                    aria-label={`Add task to ${STATUS_META[status].label}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4E5468] hover:bg-white hover:text-[#151828] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#6E7488]">
                    Drop a task here or click + to add one.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((task) => {
                      const cat = CATEGORY_META[task.category];
                      const pri = PRIORITY_META[task.priority];
                      const doneSteps = task.subtasks.filter((s) => s.done).length;
                      const prevStatus = colIndex > 0 ? COLUMNS[colIndex - 1] : null;
                      const nextStatus = colIndex < COLUMNS.length - 1 ? COLUMNS[colIndex + 1] : null;

                      return (
                        <article
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          className={`rounded-xl border border-[#D9DCE6] bg-white p-4 transition-colors hover:border-[#151828] ${
                            draggedId === task.id ? 'opacity-50' : 'opacity-100'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectTask(task.id)}
                            className="w-full text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 text-xs font-semibold mb-1.5">
                              <span style={{ color: cat.textColor }}>{cat.label}</span>
                              <span style={{ color: pri.textColor }}>{pri.label}</span>
                            </div>
                            <h3
                              className={`text-sm font-bold leading-snug ${
                                task.status === 'done'
                                  ? 'text-[#6E7488] line-through'
                                  : 'text-[#151828]'
                              }`}
                            >
                              {task.title}
                            </h3>
                            {task.notes && (
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#4E5468]">
                                {task.notes}
                              </p>
                            )}
                          </button>

                          <div className="mt-3.5 pt-3 border-t border-[#EEF1F8] flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#4E5468] tabular-nums">
                              {formatDueDateLabel(task.dueDate, todayKey, task.status === 'done')}, {formatMinutesHuman(task.estimateMinutes)}
                              {task.subtasks.length > 0 ? ` (${doneSteps}/${task.subtasks.length})` : ''}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              {prevStatus && (
                                <button
                                  type="button"
                                  onClick={() => onMoveStatus(task.id, prevStatus)}
                                  aria-label={`Move "${task.title}" to ${STATUS_META[prevStatus].label}`}
                                  title={`Move to ${STATUS_META[prevStatus].label}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] transition-colors cursor-pointer"
                                >
                                  <ArrowLeft className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {nextStatus && (
                                <button
                                  type="button"
                                  onClick={() => onMoveStatus(task.id, nextStatus)}
                                  aria-label={`Move "${task.title}" to ${STATUS_META[nextStatus].label}`}
                                  title={`Move to ${STATUS_META[nextStatus].label}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] transition-colors cursor-pointer"
                                >
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section
          aria-label="Task list table"
          className="overflow-hidden rounded-2xl border border-[#D9DCE6] bg-white"
        >
          {filtered.length === 0 ? (
            <div className="py-14 text-center">
              <p className="font-display text-lg font-bold text-[#151828]">No tasks found</p>
              <p className="mt-1 text-sm text-[#4E5468]">
                Adjust your search or filters to see more tasks.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D9DCE6] bg-[#F9FAFC] text-xs font-semibold text-[#4E5468]">
                    <th className="py-3 pl-5 pr-2 w-10">Done</th>
                    <th className="py-3 px-3">Task</th>
                    <th className="py-3 px-3">Area</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Due</th>
                    <th className="py-3 pl-3 pr-5 text-right">Estimate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DCE6] text-sm">
                  {filtered.map((task) => {
                    const done = task.status === 'done';
                    const cat = CATEGORY_META[task.category];
                    const pri = PRIORITY_META[task.priority];

                    return (
                      <tr key={task.id} className="hover:bg-[#F9FAFC] transition-colors h-[44px]">
                        <td className="py-2.5 pl-5 pr-2">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={done}
                            aria-label={`Toggle "${task.title}"`}
                            onClick={() => onToggleComplete(task.id)}
                            className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors cursor-pointer ${
                              done
                                ? 'border-[#00A878] bg-[#00A878] text-white'
                                : 'border-[#151828]/40 bg-white hover:border-[#151828]'
                            }`}
                          >
                            {done && <Check className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 max-w-[360px]">
                          <button
                            type="button"
                            onClick={() => onSelectTask(task.id)}
                            className={`truncate block text-left font-semibold hover:underline cursor-pointer ${
                              done ? 'text-[#6E7488] line-through' : 'text-[#151828]'
                            }`}
                          >
                            {task.title}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-xs font-semibold" style={{ color: cat.textColor }}>
                          {cat.label}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-xs font-semibold" style={{ color: pri.textColor }}>
                          {pri.label}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-xs text-[#4E5468]">
                          {STATUS_META[task.status].label}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-right text-xs text-[#4E5468] tabular-nums">
                          {formatDueDateLabel(task.dueDate, todayKey, done)}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 whitespace-nowrap text-right text-xs font-semibold text-[#151828] tabular-nums">
                          {formatMinutesHuman(task.estimateMinutes)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
