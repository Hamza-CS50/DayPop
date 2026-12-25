import { useState } from 'react';
import { X } from 'lucide-react';
import type { WorkspacePreferences } from '../types';

interface SettingsModalProps {
  preferences: WorkspacePreferences;
  onSave: (next: Partial<WorkspacePreferences>) => void;
  onResetWorkspace: () => void;
  onClose: () => void;
}

export function SettingsModal({
  preferences,
  onSave,
  onResetWorkspace,
  onClose,
}: SettingsModalProps) {
  const [displayName, setDisplayName] = useState(preferences.displayName);
  const [goal, setGoal] = useState(preferences.dailyFocusGoalMinutes);
  const [sprint, setSprint] = useState<15 | 25 | 45>(preferences.defaultSprintMinutes);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      displayName: displayName.trim() || 'Alex',
      dailyFocusGoalMinutes: Math.min(480, Math.max(15, Math.round(goal || 120))),
      defaultSprintMinutes: sprint,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#151828]/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="tactile-frame w-full max-w-md rounded-2xl bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D9DCE6]">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#151828]">
            Workspace settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="pref-name" className="block text-xs font-semibold text-[#151828] mb-1.5">
              Display name
            </label>
            <input
              id="pref-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3.5 py-2 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pref-goal" className="block text-xs font-semibold text-[#151828] mb-1.5">
              Daily focus target (minutes)
            </label>
            <input
              id="pref-goal"
              type="number"
              min={15}
              max={480}
              step={15}
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3.5 py-2 text-sm text-[#151828] tabular-nums focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#151828] mb-1.5">
              Default sprint length
            </span>
            <div className="flex items-center gap-2">
              {([15, 25, 45] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSprint(mins)}
                  className={`flex-1 rounded-xl border py-2 text-sm font-semibold tabular-nums cursor-pointer transition-colors ${
                    sprint === mins
                      ? 'border-[#151828] bg-[#2243E8] text-white'
                      : 'border-[#D9DCE6] bg-[#F9FAFC] text-[#4E5468] hover:text-[#151828]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#D9DCE6] pt-4">
            <p className="text-xs text-[#4E5468] mb-2">
              All workspace items are stored locally in your browser.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-semibold text-[#B51F44] hover:underline cursor-pointer"
              >
                Reset demo workspace
              </button>
            ) : (
              <div className="flex items-center gap-3 rounded-xl bg-[#FDECEF] px-3 py-2">
                <span className="text-xs font-medium text-[#151828]">Restore starter data?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetWorkspace();
                    onClose();
                  }}
                  className="text-xs font-bold text-[#B51F44] hover:underline cursor-pointer"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs font-medium text-[#4E5468] hover:text-[#151828] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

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
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
