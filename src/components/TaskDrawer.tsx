import { useState } from 'react';
import { Check, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import {
  CATEGORY_META,
  STATUS_META,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceCategory,
} from '../types';
import { suggestSubtasks } from '../services/aiClient';

interface TaskDrawerProps {
  task: Task;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Task>) => void;
  onMoveStatus: (id: string, status: TaskStatus) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddSubtask: (taskId: string, text: string) => void;
  onRemoveSubtask: (taskId: string, subtaskId: string) => void;
  onDelete: (id: string) => void;
  onNotify: (message: string) => void;
}

export function TaskDrawer({
  task,
  onClose,
  onUpdate,
  onMoveStatus,
  onToggleSubtask,
  onAddSubtask,
  onRemoveSubtask,
  onDelete,
  onNotify,
}: TaskDrawerProps) {
  const [newStep, setNewStep] = useState('');
  const [loadingSteps, setLoadingSteps] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStep.trim()) return;
    onAddSubtask(task.id, newStep.trim());
    setNewStep('');
  };

  const handleSuggestSteps = async () => {
    setLoadingSteps(true);
    setStepError(null);
    try {
      const steps = await suggestSubtasks({
        title: task.title,
        notes: task.notes,
        category: task.category,
      });
      if (steps.length === 0) {
        setStepError('Could not generate steps for this task. Try adding a bit more detail.');
        return;
      }
      steps.forEach((text) => onAddSubtask(task.id, text));
      onNotify(`Added ${steps.length} suggested steps.`);
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Could not suggest steps right now.');
    } finally {
      setLoadingSteps(false);
    }
  };

  const doneCount = task.subtasks.filter((s) => s.done).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit task ${task.title}`}
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-[#151828]/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white border-l-2 border-[#151828] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#D9DCE6] px-6 py-4">
          <p className="text-sm font-semibold text-[#4E5468]">Task details</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onDelete(task.id);
                onClose();
              }}
              aria-label={`Delete "${task.title}"`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9DCE6] text-[#4E5468] hover:border-[#B51F44] hover:text-[#B51F44] transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close task details"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9DCE6] text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div>
            <label htmlFor="drawer-title" className="block text-xs font-medium text-[#4E5468] mb-1.5">
              Title
            </label>
            <input
              id="drawer-title"
              type="text"
              value={task.title}
              onChange={(e) => onUpdate(task.id, { title: e.target.value })}
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3.5 py-2.5 font-display text-lg font-bold text-[#151828] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="drawer-status" className="block text-xs font-medium text-[#4E5468] mb-1.5">
                Status
              </label>
              <select
                id="drawer-status"
                value={task.status}
                onChange={(e) => onMoveStatus(task.id, e.target.value as TaskStatus)}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                {(Object.keys(STATUS_META) as TaskStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="drawer-priority" className="block text-xs font-medium text-[#4E5468] mb-1.5">
                Priority
              </label>
              <select
                id="drawer-priority"
                value={task.priority}
                onChange={(e) => onUpdate(task.id, { priority: e.target.value as TaskPriority })}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="drawer-category" className="block text-xs font-medium text-[#4E5468] mb-1.5">
                Area
              </label>
              <select
                id="drawer-category"
                value={task.category}
                onChange={(e) => onUpdate(task.id, { category: e.target.value as WorkspaceCategory })}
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
              <label htmlFor="drawer-estimate" className="block text-xs font-medium text-[#4E5468] mb-1.5">
                Estimate (minutes)
              </label>
              <input
                id="drawer-estimate"
                type="number"
                min={5}
                max={480}
                step={5}
                value={task.estimateMinutes}
                onChange={(e) => {
                  const val = Math.min(480, Math.max(5, Number(e.target.value) || 5));
                  onUpdate(task.id, { estimateMinutes: val });
                }}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] tabular-nums focus:border-[#2243E8] focus:outline-none"
              />
            </div>

            <div className="col-span-2">
              <label htmlFor="drawer-due" className="block text-xs font-medium text-[#4E5468] mb-1.5">
                Due date
              </label>
              <input
                id="drawer-due"
                type="date"
                value={task.dueDate}
                onChange={(e) => onUpdate(task.id, { dueDate: e.target.value })}
                className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] tabular-nums focus:border-[#2243E8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="drawer-notes" className="block text-xs font-medium text-[#4E5468] mb-1.5">
              Notes
            </label>
            <textarea
              id="drawer-notes"
              rows={3}
              value={task.notes}
              onChange={(e) => onUpdate(task.id, { notes: e.target.value })}
              placeholder="Add context, links, or success criteria..."
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3.5 py-2.5 text-sm leading-relaxed text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          {/* Checklist */}
          <div className="border-t border-[#D9DCE6] pt-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#151828]">Checklist</h3>
                <p className="text-xs text-[#4E5468] tabular-nums">
                  {task.subtasks.length === 0
                    ? 'Break this task into smaller steps'
                    : `${doneCount} of ${task.subtasks.length} steps complete`}
                </p>
              </div>
              <button
                type="button"
                disabled={loadingSteps}
                onClick={handleSuggestSteps}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF1F8] px-3 py-1.5 text-xs font-semibold text-[#151828] hover:bg-[#DCE2F0] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {loadingSteps ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2243E8]" />
                    <span>Thinking...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-[#2243E8]" />
                    <span>Suggest steps</span>
                  </>
                )}
              </button>
            </div>

            {stepError && (
              <p role="alert" className="mb-3 text-xs font-medium text-[#B51F44]">
                {stepError}
              </p>
            )}

            {task.subtasks.length > 0 && (
              <ul className="space-y-2 mb-3">
                {task.subtasks.map((st) => (
                  <li key={st.id} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={st.done}
                      aria-label={`Toggle step "${st.text}"`}
                      onClick={() => onToggleSubtask(task.id, st.id)}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                        st.done
                          ? 'border-[#00A878] bg-[#00A878] text-white'
                          : 'border-[#BFC5D6] bg-white hover:border-[#151828]'
                      }`}
                    >
                      {st.done && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <span
                      className={`flex-1 text-sm ${
                        st.done ? 'text-[#6E7488] line-through' : 'text-[#151828]'
                      }`}
                    >
                      {st.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveSubtask(task.id, st.id)}
                      aria-label={`Remove step "${st.text}"`}
                      className="text-xs text-[#6E7488] hover:text-[#B51F44] p-1 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddStep} className="flex gap-2">
              <label htmlFor="new-step-input" className="sr-only">
                New checklist step
              </label>
              <input
                id="new-step-input"
                type="text"
                value={newStep}
                onChange={(e) => setNewStep(e.target.value)}
                placeholder="Add a step..."
                className="flex-1 rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#151828] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262B42] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-[#D9DCE6] px-6 py-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn rounded-xl bg-[#FFBE0B] px-5 py-2 text-sm font-bold text-[#151828] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
