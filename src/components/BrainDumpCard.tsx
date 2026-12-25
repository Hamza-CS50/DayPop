import { useState } from 'react';
import { Check, Loader2, Plus, Wand2, X } from 'lucide-react';
import { CATEGORY_META, PRIORITY_META, type ParsedTaskDraft } from '../types';
import { parseBrainDumpTasks } from '../services/aiClient';
import { generateId } from '../utils/workspaceLogic';

interface BrainDumpCardProps {
  todayKey: string;
  onAddDrafts: (drafts: ParsedTaskDraft[]) => void;
}

export function BrainDumpCard({ todayKey, onAddDrafts }: BrainDumpCardProps) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ParsedTaskDraft[]>([]);

  const handleOrganize = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setError('Type a few rough ideas or paste meeting notes first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const parsed = await parseBrainDumpTasks(trimmed, todayKey);
      if (parsed.length === 0) {
        setError('No clear tasks were found. Try describing specific action items.');
        return;
      }
      setDrafts(
        parsed.map((item) => ({
          ...item,
          id: generateId('draft'),
          selected: true,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not organize notes right now.');
    } finally {
      setLoading(false);
    }
  };

  const toggleDraft = (id: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, selected: !d.selected } : d))
    );
  };

  const selectedCount = drafts.filter((d) => d.selected).length;

  const handleCommit = () => {
    const chosen = drafts.filter((d) => d.selected);
    if (chosen.length === 0) return;
    onAddDrafts(chosen);
    setDrafts([]);
    setText('');
    setError(null);
  };

  return (
    <section
      aria-label="Turn rough notes into tasks"
      className="rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h3 className="font-display text-lg font-bold tracking-tight text-[#151828]">
            Turn rough notes into tasks
          </h3>
          <p className="text-xs text-[#4E5468] mt-0.5">
            Paste meeting notes or a quick brain dump to sort it into actionable steps
          </p>
        </div>
        {drafts.length > 0 && (
          <button
            type="button"
            onClick={() => setDrafts([])}
            className="text-xs font-semibold text-[#4E5468] hover:text-[#151828] inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Discard drafts</span>
          </button>
        )}
      </div>

      <form onSubmit={handleOrganize} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="brain-dump-input" className="sr-only">
          Messy notes or task ideas
        </label>
        <input
          id="brain-dump-input"
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Call Sam about launch graphics, draft newsletter intro, book studio room for Friday..."
          className="flex-1 rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-4 py-2.5 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="tactile-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#2243E8] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Organizing...</span>
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4 text-[#FFBE0B]" />
              <span>Organize notes</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-semibold text-[#B51F44]">
          {error}
        </p>
      )}

      {loading && (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-12 w-full rounded-xl bg-[#EEF1F8] animate-pulse" />
          ))}
        </div>
      )}

      {drafts.length > 0 && !loading && (
        <div className="mt-4 divide-y divide-[#D9DCE6] border-t border-[#D9DCE6]">
          {drafts.map((draft) => {
            const cat = CATEGORY_META[draft.category];
            const pri = PRIORITY_META[draft.priority];
            return (
              <div key={draft.id} className="flex items-start gap-3 py-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={draft.selected}
                  aria-label={`Select "${draft.title}"`}
                  onClick={() => toggleDraft(draft.id)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    draft.selected
                      ? 'border-[#151828] bg-[#2243E8] text-white'
                      : 'border-[#BFC5D6] bg-white hover:border-[#151828]'
                  }`}
                >
                  {draft.selected && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-semibold ${
                      draft.selected ? 'text-[#151828]' : 'text-[#6E7488] line-through'
                    }`}
                  >
                    {draft.title}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-[#4E5468] tabular-nums">
                    <span className="font-semibold" style={{ color: cat.textColor }}>
                      {cat.label}
                    </span>
                    <span style={{ color: pri.textColor }}>{pri.label} priority</span>
                    <span>{draft.estimateMinutes} min</span>
                    <span>Due {draft.dueDate}</span>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="pt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-[#4E5468] tabular-nums">
              {selectedCount} of {drafts.length} selected
            </p>
            <button
              type="button"
              onClick={handleCommit}
              disabled={selectedCount === 0}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFBE0B] px-4 py-2 text-xs font-bold text-[#151828] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add selected</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
