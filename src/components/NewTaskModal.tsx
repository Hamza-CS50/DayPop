import { useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_META,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceCategory,
} from '../types';
import { validateTaskInput } from '../utils/workspaceLogic';

interface NewTaskModalProps {
  defaultDueDate: string;
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onCreate: (input: {
    title: string;
    notes: string;
    status: TaskStatus;
    priority: TaskPriority;
    category: WorkspaceCategory;
    estimateMinutes: number;
    dueDate: string;
  }) => void;
}

export function NewTaskModal({
  defaultDueDate,
  defaultStatus = 'todo',
  onClose,
  onCreate,
}: NewTaskModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<WorkspaceCategory>('strategy');
  const [estimateMinutes, setEstimateMinutes] = useState(30);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateTaskInput({ title, estimateMinutes, dueDate });
    if (err) {
      setError(err);
      return;
    }
    onCreate({
      title: title.trim(),
      notes: notes.trim(),
      status,
      priority,
      category,
      estimateMinutes,
      dueDate,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create new task"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#151828]/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="tactile-frame w-full max-w-lg rounded-2xl bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D9DCE6]">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#151828]">
            New task
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new task modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-task-title" className="block text-xs font-semibold text-[#151828] mb-1.5">
              What needs to happen?
            </label>
            <input
              id="new-task-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Ship launch checklist"
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3.5 py-2.5 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-task-category" className="block text-xs font-semibold text-[#151828] mb-1.5">
                Area
              </label>
              <select
                id="new-task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as WorkspaceCategory)}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                {(Object.keys(CATEGORY_META) as WorkspaceCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-task-priority" className="block text-xs font-semibold text-[#151828] mb-1.5">
                Priority
              </label>
              <select
                id="new-task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="new-task-status" className="block text-xs font-semibold text-[#151828] mb-1.5">
                Column
              </label>
              <select
                id="new-task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label htmlFor="new-task-estimate" className="block text-xs font-semibold text-[#151828] mb-1.5">
                Estimate (min)
              </label>
              <input
                id="new-task-estimate"
                type="number"
                min={5}
                max={480}
                step={5}
                value={estimateMinutes}
                onChange={(e) => setEstimateMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] tabular-nums focus:border-[#2243E8] focus:outline-none"
              />
            </div>

            <div className="col-span-2">
              <label htmlFor="new-task-due" className="block text-xs font-semibold text-[#151828] mb-1.5">
                Due date
              </label>
              <input
                id="new-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] tabular-nums focus:border-[#2243E8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-task-notes" className="block text-xs font-semibold text-[#151828] mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="new-task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Helpful context or links..."
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3.5 py-2 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-[#B51F44]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="tactile-btn rounded-xl bg-[#FFBE0B] px-5 py-2 text-sm font-bold text-[#151828] cursor-pointer"
            >
              Add task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
