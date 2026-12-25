import { useState } from 'react';
import {
  FilePlus2,
  Loader2,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_META,
  type NoteItem,
  type WorkspaceCategory,
  type WriteAssistAction,
} from '../types';
import { runWriteAssist } from '../services/aiClient';
import { extractActionLines, filterAndSortNotes } from '../utils/workspaceLogic';

interface WriterViewProps {
  notes: NoteItem[];
  onCreateNote: () => NoteItem;
  onUpdateNote: (id: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (id: string) => void;
  onSendActionsToTasks: (lines: string[], category: WorkspaceCategory) => void;
}

const AI_ACTIONS: Array<{ id: WriteAssistAction; label: string }> = [
  { id: 'summarize', label: 'Summarize' },
  { id: 'action_items', label: 'Extract action items' },
  { id: 'brighten', label: 'Brighten tone' },
  { id: 'expand', label: 'Expand outline' },
];

export function WriterView({
  notes,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onSendActionsToTasks,
}: WriterViewProps) {
  const [selectedId, setSelectedId] = useState<string>(notes[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<WorkspaceCategory | 'all'>('all');
  const [busyAction, setBusyAction] = useState<WriteAssistAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previousDraft, setPreviousDraft] = useState<{ noteId: string; content: string } | null>(null);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);

  const visibleNotes = filterAndSortNotes(notes, search, categoryFilter);
  const activeNote = notes.find((n) => n.id === selectedId) ?? visibleNotes[0] ?? null;

  const handleNew = () => {
    const created = onCreateNote();
    setSelectedId(created.id);
    setPreviousDraft(null);
    setSuggestedActions([]);
    setError(null);
  };

  const handleAssist = async (action: WriteAssistAction) => {
    if (!activeNote) return;
    if (activeNote.content.trim().length < 5) {
      setError('Write a few words in the note first before using AI assist.');
      return;
    }
    setBusyAction(action);
    setError(null);
    try {
      const result = await runWriteAssist({
        action,
        title: activeNote.title,
        content: activeNote.content,
      });

      if (action === 'action_items') {
        const lines = extractActionLines(result);
        setSuggestedActions(lines.length > 0 ? lines : [result.trim()]);
      } else {
        setPreviousDraft({ noteId: activeNote.id, content: activeNote.content });
        onUpdateNote(activeNote.id, { content: result });
        setSuggestedActions([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not polish your note right now.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUndo = () => {
    if (!previousDraft || !activeNote || previousDraft.noteId !== activeNote.id) return;
    onUpdateNote(activeNote.id, { content: previousDraft.content });
    setPreviousDraft(null);
  };

  const wordCount = activeNote
    ? activeNote.content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <aside className="lg:col-span-4 rounded-2xl border border-[#D9DCE6] bg-white p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-lg font-bold text-[#151828]">Library</h2>
          <button
            type="button"
            onClick={handleNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2243E8] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1A34BA] transition-colors cursor-pointer"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>New note</span>
          </button>
        </div>

        <div className="space-y-2 mb-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7488]" />
            <label htmlFor="writer-search" className="sr-only">
              Search notes
            </label>
            <input
              id="writer-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search briefs..."
              className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] pl-9 pr-3 py-1.5 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
            />
          </div>

          <label htmlFor="writer-cat-filter" className="sr-only">
            Filter notes by area
          </label>
          <select
            id="writer-cat-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as WorkspaceCategory | 'all')}
            className="w-full rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-1.5 text-xs text-[#151828] focus:border-[#2243E8] focus:outline-none"
          >
            <option value="all">All areas</option>
            {(Object.keys(CATEGORY_META) as WorkspaceCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>

        {visibleNotes.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#4E5468]">
            No notes match your search.
          </div>
        ) : (
          <ul className="space-y-1.5">
            {visibleNotes.map((note) => {
              const selected = activeNote?.id === note.id;
              const cat = CATEGORY_META[note.category];
              return (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(note.id);
                      setError(null);
                      setSuggestedActions([]);
                    }}
                    className={`w-full rounded-xl p-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EEF1F8] text-[#151828]'
                        : 'hover:bg-[#F9FAFC] text-[#151828]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-bold">
                        {note.title || 'Untitled note'}
                      </p>
                      {note.pinned && (
                        <Pin className="h-3.5 w-3.5 shrink-0 text-[#2243E8] mt-0.5" aria-label="Pinned" />
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#4E5468] leading-relaxed">
                      {note.content || 'Start writing...'}
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold" style={{ color: cat.textColor }}>
                      {cat.label}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <section className="lg:col-span-8 rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6 min-h-[540px] flex flex-col">
        {!activeNote ? (
          <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
            <h3 className="font-display text-xl font-bold text-[#151828]">
              Pick a note or start a new brief
            </h3>
            <p className="mt-1 text-sm text-[#4E5468]">
              Draft briefs, meeting recaps, and ideas with one-click AI polish.
            </p>
            <button
              type="button"
              onClick={handleNew}
              className="tactile-btn mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FFBE0B] px-4 py-2.5 text-sm font-bold text-[#151828] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create first note</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D9DCE6]">
              <div className="flex items-center gap-3">
                <label htmlFor="note-category" className="sr-only">
                  Note area
                </label>
                <select
                  id="note-category"
                  value={activeNote.category}
                  onChange={(e) =>
                    onUpdateNote(activeNote.id, {
                      category: e.target.value as WorkspaceCategory,
                    })
                  }
                  className="rounded-lg border border-[#D9DCE6] bg-[#F9FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#151828] focus:border-[#2243E8] focus:outline-none"
                >
                  {(Object.keys(CATEGORY_META) as WorkspaceCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[#6E7488] tabular-nums">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNote(activeNote.id, { pinned: !activeNote.pinned })
                  }
                  aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeNote.pinned
                      ? 'border-[#151828] bg-[#EEF2FF] text-[#1A34BA]'
                      : 'border-[#D9DCE6] bg-white text-[#4E5468] hover:text-[#151828]'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                  <span>{activeNote.pinned ? 'Pinned' : 'Pin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteNote(activeNote.id);
                    setSuggestedActions([]);
                    setPreviousDraft(null);
                  }}
                  aria-label={`Delete "${activeNote.title}"`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D9DCE6] bg-white text-[#4E5468] hover:border-[#B51F44] hover:text-[#B51F44] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="note-title-input" className="sr-only">
                Note title
              </label>
              <input
                id="note-title-input"
                type="text"
                value={activeNote.title}
                onChange={(e) =>
                  onUpdateNote(activeNote.id, { title: e.target.value })
                }
                placeholder="Note title..."
                className="w-full bg-transparent font-display text-2xl sm:text-[30px] font-bold tracking-tight text-[#151828] placeholder:text-[#A0A6B8] focus:outline-none"
              />
            </div>

            <div className="my-4 flex flex-wrap items-center gap-2">
              {AI_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAssist(action.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-1.5 text-xs font-semibold text-[#151828] hover:border-[#151828] hover:bg-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {busyAction === action.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2243E8]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#E63963]" />
                  )}
                  <span>{action.label}</span>
                </button>
              ))}
              {previousDraft && previousDraft.noteId === activeNote.id && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#2243E8] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Undo AI edit</span>
                </button>
              )}
            </div>

            {error && (
              <p role="alert" className="mb-3 text-xs font-semibold text-[#B51F44]">
                {error}
              </p>
            )}

            <label htmlFor="note-body-textarea" className="sr-only">
              Note body
            </label>
            <textarea
              id="note-body-textarea"
              value={activeNote.content}
              onChange={(e) =>
                onUpdateNote(activeNote.id, { content: e.target.value })
              }
              placeholder="Write your brief, meeting notes, or rough thoughts here..."
              className="flex-1 min-h-[280px] max-w-[72ch] w-full resize-y bg-transparent text-[15px] leading-relaxed text-[#151828] placeholder:text-[#A0A6B8] focus:outline-none"
            />

            {suggestedActions.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[#D9DCE6]">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h4 className="font-display text-sm font-bold text-[#151828]">
                    Extracted action items
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      onSendActionsToTasks(suggestedActions, activeNote.category);
                      setSuggestedActions([]);
                    }}
                    className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFBE0B] px-3.5 py-1.5 text-xs font-bold text-[#151828] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Send all to tasks</span>
                  </button>
                </div>
                <ul className="space-y-1.5 text-sm text-[#151828]">
                  {suggestedActions.map((line, idx) => (
                    <li key={`${line}-${idx}`} className="flex items-baseline gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2243E8] shrink-0 translate-y-[-2px]" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
