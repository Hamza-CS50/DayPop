import { useState } from 'react';
import { Check, ChevronRight, Plus, Search } from 'lucide-react';
import {
  CATEGORY_META,
  PRIORITY_META,
  type FocusSession,
  type ParsedTaskDraft,
  type Task,
} from '../types';
import {
  computeTodayStats,
  computeWeeklyMomentum,
  formatDueDateLabel,
  formatMinutesHuman,
  getTodayQueue,
} from '../utils/workspaceLogic';
import { FocusTimer } from './FocusTimer';
import { WeeklyMomentumChart } from './Charts';
import { BrainDumpCard } from './BrainDumpCard';

interface TodayViewProps {
  displayName: string;
  dailyFocusGoalMinutes: number;
  defaultSprintMinutes: 15 | 25 | 45;
  tasks: Task[];
  focusSessions: FocusSession[];
  todayKey: string;
  activeFocusTaskId: string;
  onChangeActiveFocusTask: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onSelectTask: (id: string) => void;
  onLogFocusSession: (minutes: number, taskId?: string) => void;
  onAddDraftTasks: (drafts: ParsedTaskDraft[]) => void;
  onOpenNewTask: () => void;
}

const QUEUE_FILTERS: Array<{ id: 'all' | 'high' | 'focus' | 'done'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'high', label: 'High priority' },
  { id: 'focus', label: 'In progress' },
  { id: 'done', label: 'Done' },
];

export function TodayView({
  displayName,
  dailyFocusGoalMinutes,
  defaultSprintMinutes,
  tasks,
  focusSessions,
  todayKey,
  activeFocusTaskId,
  onChangeActiveFocusTask,
  onToggleComplete,
  onSelectTask,
  onLogFocusSession,
  onAddDraftTasks,
  onOpenNewTask,
}: TodayViewProps) {
  const [queueFilter, setQueueFilter] = useState<'all' | 'high' | 'focus' | 'done'>('all');
  const [search, setSearch] = useState('');

  const stats = computeTodayStats(tasks, focusSessions, todayKey, dailyFocusGoalMinutes);
  const weekly = computeWeeklyMomentum(tasks, focusSessions, todayKey);
  const queue = getTodayQueue(tasks, todayKey, queueFilter, search);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Signature Cobalt Studio Hero Split */}
      <section className="tactile-frame grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden rounded-2xl bg-[#2243E8] text-white">
        <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="text-sm font-medium text-white/80 mb-2">{dateLabel}</p>
            <h1 className="font-display text-3xl sm:text-[42px] font-extrabold tracking-tight leading-[1.06] text-white text-balance">
              {greeting}, {displayName}. Let&apos;s knock out the big stuff.
            </h1>
            <p className="mt-3 max-w-lg text-sm sm:text-[15px] leading-relaxed text-white/85">
              {stats.highPriorityOpen} high-priority{' '}
              {stats.highPriorityOpen === 1 ? 'task is' : 'tasks are'} waiting today, with{' '}
              <span className="font-semibold text-white tabular-nums">
                {formatMinutesHuman(Math.max(0, dailyFocusGoalMinutes - stats.focusMinutesToday))}
              </span>{' '}
              remaining on your daily focus target.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenNewTask}
              className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-[#FFBE0B] px-5 py-2.5 text-sm font-bold text-[#151828] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add task</span>
            </button>

            <div className="flex items-center gap-3 text-xs font-semibold text-white/90">
              <span>Daily goal</span>
              <div className="h-2.5 w-28 overflow-hidden rounded-full bg-white/25 border border-[#151828]/40">
                <div
                  className="h-full rounded-full bg-[#FFBE0B] transition-all duration-300"
                  style={{ width: `${stats.focusGoalPercent}%` }}
                />
              </div>
              <span className="tabular-nums">{stats.focusGoalPercent}%</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[200px] lg:border-l-2 border-t-2 lg:border-t-0 border-[#151828] bg-[#EEF1F8] overflow-hidden">
          <img
            src="/src/assets/images/cover_product_launch_1798227711522.jpg"
            alt="Colorful painted wooden geometric blocks arranged like a staircase in bright sunlight"
            referrerPolicy="no-referrer"
            className="h-full w-full lg:h-full object-cover object-center"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      </section>

      {/* Borderless Hairline Progress Ledger (avoids repetitive 4-box SaaS stat strip) */}
      <section
        aria-label="Today summary metrics"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#D9DCE6] divide-y lg:divide-y-0 lg:divide-x divide-[#D9DCE6]"
      >
        {[
          {
            label: 'Completed today',
            value: String(stats.completedToday),
            detail: `${stats.openCount} open remaining`,
          },
          {
            label: 'Focused today',
            value: formatMinutesHuman(stats.focusMinutesToday),
            detail: `Target ${formatMinutesHuman(dailyFocusGoalMinutes)}`,
          },
          {
            label: 'High priority',
            value: String(stats.highPriorityOpen),
            detail: 'Open to clear first',
          },
          {
            label: 'Active streak',
            value: `${stats.streakDays}d`,
            detail: stats.streakDays === 1 ? 'Day in a row' : 'Days in a row',
          },
        ].map((metric, idx) => (
          <div
            key={metric.label}
            className={`py-4 ${
              idx % 2 === 0 ? 'pr-4 lg:px-5' : 'pl-4 lg:px-5'
            } ${idx === 0 ? 'lg:pl-1' : ''} ${idx === 3 ? 'lg:pr-1' : ''}`}
          >
            <p className="text-xs font-medium text-[#4E5468]">{metric.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#151828] tabular-nums">
              {metric.value}
            </p>
            <p className="mt-0.5 text-xs text-[#6E7488] tabular-nums">{metric.detail}</p>
          </div>
        ))}
      </section>

      {/* Focus Sprint (focal framed card) + Weekly Momentum (quiet flat surface) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="tactile-frame lg:col-span-5 rounded-2xl bg-white p-5 sm:p-6">
          <FocusTimer
            tasks={tasks}
            defaultMinutes={defaultSprintMinutes}
            activeTaskId={activeFocusTaskId}
            onChangeActiveTask={onChangeActiveFocusTask}
            onLogSession={onLogFocusSession}
          />
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6">
          <WeeklyMomentumChart data={weekly} goalMinutes={dailyFocusGoalMinutes} compact />
        </div>
      </section>

      {/* AI Brain Dump */}
      <BrainDumpCard todayKey={todayKey} onAddDrafts={onAddDraftTasks} />

      {/* Today's Queue */}
      <section
        aria-label="Today's queue"
        className="rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#D9DCE6]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#151828]">
              Today&apos;s queue
            </h2>
            <p className="text-xs text-[#4E5468] mt-0.5 tabular-nums">
              {queue.length} {queue.length === 1 ? 'task' : 'tasks'} shown
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7488]" />
              <label htmlFor="today-search" className="sr-only">
                Search today&apos;s tasks
              </label>
              <input
                id="today-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search queue..."
                className="w-full sm:w-48 rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] pl-9 pr-3 py-1.5 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label="Filter queue"
              className="flex items-center gap-1 rounded-xl bg-[#EEF1F8] p-1 overflow-x-auto"
            >
              {QUEUE_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    queueFilter === tab.id
                      ? 'bg-[#151828] text-white'
                      : 'text-[#4E5468] hover:text-[#151828]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {queue.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-display text-lg font-bold text-[#151828]">
              Nothing matching right now
            </p>
            <p className="mt-1 text-sm text-[#4E5468]">
              {search || queueFilter !== 'all'
                ? 'Clear your search or switch back to All to view the full queue.'
                : 'Add a task to plan your next sprint.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {(search || queueFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setQueueFilter('all');
                  }}
                  className="rounded-xl border border-[#D9DCE6] bg-white px-4 py-2 text-xs font-semibold text-[#151828] hover:bg-[#EEF1F8] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNewTask}
                className="tactile-btn rounded-xl bg-[#FFBE0B] px-4 py-2 text-xs font-bold text-[#151828] cursor-pointer"
              >
                Add task
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[#D9DCE6]">
            {queue.map((task) => {
              const cat = CATEGORY_META[task.category];
              const pri = PRIORITY_META[task.priority];
              const done = task.status === 'done';
              const doneSubtasks = task.subtasks.filter((s) => s.done).length;

              return (
                <li
                  key={task.id}
                  className="group flex items-center gap-3.5 py-3.5 hover:bg-[#F9FAFC] -mx-3 px-3 rounded-xl transition-colors"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={done ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
                    onClick={() => onToggleComplete(task.id)}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors cursor-pointer ${
                      done
                        ? 'border-[#00A878] bg-[#00A878] text-white'
                        : 'border-[#151828]/40 bg-white hover:border-[#151828]'
                    }`}
                  >
                    {done && <Check className="h-3.5 w-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTask(task.id)}
                    className="flex flex-1 min-w-0 items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-semibold ${
                          done ? 'text-[#6E7488] line-through' : 'text-[#151828]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-[#4E5468] tabular-nums">
                        <span className="font-semibold" style={{ color: cat.textColor }}>
                          {cat.label}
                        </span>
                        <span style={{ color: pri.textColor }}>{pri.label} priority</span>
                        <span>{formatDueDateLabel(task.dueDate, todayKey, done)}</span>
                        {task.subtasks.length > 0 && (
                          <span>
                            {doneSubtasks}/{task.subtasks.length} steps
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold text-[#4E5468] tabular-nums">
                        {formatMinutesHuman(task.estimateMinutes)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#8E95A8] group-hover:text-[#151828] transition-colors" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
