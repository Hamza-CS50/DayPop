import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  type AspectRatio,
  type VisualAsset,
  type WorkspaceCategory,
} from '../types';
import { generateVisualBrief, type VisualBriefResponse } from '../services/aiClient';
import { validateVisualPrompt } from '../utils/workspaceLogic';

interface VisualsViewProps {
  visuals: VisualAsset[];
  onAddVisual: (asset: VisualAsset) => void;
  onDeleteVisual: (id: string) => void;
  onNotify: (message: string) => void;
}

interface SavedBriefCard extends VisualBriefResponse {
  id: string;
  category: WorkspaceCategory;
  aspectRatio: AspectRatio;
}

const RATIOS: AspectRatio[] = ['16:9', '4:3', '1:1'];

export function VisualsView({
  visuals,
  onAddVisual,
  onDeleteVisual,
  onNotify,
}: VisualsViewProps) {
  const [filterCat, setFilterCat] = useState<WorkspaceCategory | 'all'>('all');
  const [idea, setIdea] = useState('');
  const [category, setCategory] = useState<WorkspaceCategory>('design');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [briefs, setBriefs] = useState<SavedBriefCard[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<VisualAsset | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleVisuals =
    filterCat === 'all' ? visuals : visuals.filter((v) => v.category === filterCat);

  const handleGenerateBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateVisualPrompt(idea);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const brief = await generateVisualBrief({ idea: idea.trim(), category, aspectRatio });
      setBriefs((prev) => [
        {
          ...brief,
          id: `brief-${Date.now().toString(36)}`,
          category,
          aspectRatio,
        },
        ...prev,
      ]);
      setIdea('');
      onNotify('Drafted a new visual brief.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not draft visual brief right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Uploaded images must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 60);
        onAddVisual({
          id: `vis-${Date.now().toString(36)}`,
          title: cleanTitle || 'Uploaded reference',
          prompt: `Uploaded visual reference for ${CATEGORY_META[category].label}`,
          category,
          aspectRatio: '4:3',
          imageUrl: reader.result,
          createdAt: new Date().toISOString(),
          source: 'generated',
        });
        onNotify('Added image to your moodboard.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const copyPrompt = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
      onNotify('Prompt copied to clipboard.');
    } catch {
      onNotify('Select and copy the prompt text manually.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#151828]">
              Moodboard and art direction
            </h2>
            <p className="text-xs text-[#4E5468] mt-1 max-w-xl">
              Upload your own references or turn an idea into a studio palette, framing note, and ready-to-use shot prompt.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D9DCE6] bg-white px-4 py-2 text-xs font-semibold text-[#151828] hover:bg-[#EEF1F8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload image</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleGenerateBrief} className="space-y-3">
          <div className="flex flex-col lg:flex-row gap-3">
            <label htmlFor="visual-idea-input" className="sr-only">
              Describe your visual concept
            </label>
            <input
              id="visual-idea-input"
              type="text"
              value={idea}
              onChange={(e) => {
                setIdea(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Playful desk scene introducing our summer maker kit with bright paper shapes..."
              className="flex-1 rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-4 py-2.5 text-sm text-[#151828] placeholder:text-[#6E7488] focus:border-[#2243E8] focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="visual-cat-select" className="sr-only">
                Project area
              </label>
              <select
                id="visual-cat-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as WorkspaceCategory)}
                className="rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] px-3 py-2.5 text-sm text-[#151828] focus:border-[#2243E8] focus:outline-none"
              >
                {(Object.keys(CATEGORY_META) as WorkspaceCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>

              <div role="group" aria-label="Aspect ratio" className="flex items-center gap-1 rounded-xl bg-[#EEF1F8] p-1">
                {RATIOS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      aspectRatio === r ? 'bg-[#151828] text-white' : 'text-[#4E5468] hover:text-[#151828]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-[#FFBE0B] px-4 py-2.5 text-sm font-bold text-[#151828] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Drafting...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" />
                    <span>Draft brief</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-[#B51F44]">
              {error}
            </p>
          )}
        </form>

        {briefs.length > 0 && (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 pt-5 border-t border-[#D9DCE6]">
            {briefs.map((brief) => (
              <article
                key={brief.id}
                className="rounded-xl border border-[#D9DCE6] bg-[#F9FAFC] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex h-9 w-full overflow-hidden rounded-lg border border-[#151828] mb-3">
                    {brief.palette.map((hex) => (
                      <div key={hex} className="flex-1 h-full" style={{ backgroundColor: hex }} title={hex} />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 text-xs text-[#4E5468] tabular-nums">
                    <span className="font-semibold text-[#151828]">{CATEGORY_META[brief.category].label}</span>
                    <span>{brief.aspectRatio}</span>
                    <span>{brief.palette.join('  ')}</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#151828]">
                    {brief.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4E5468]">{brief.mood}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#151828]">
                    <span className="font-bold">Framing:</span> {brief.compositionTip}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#D9DCE6] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyPrompt(brief.id, brief.photoPrompt)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2243E8] hover:underline cursor-pointer"
                  >
                    {copiedId === brief.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied prompt</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy shot prompt</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBriefs((prev) => prev.filter((b) => b.id !== brief.id))}
                    aria-label={`Remove brief "${brief.title}"`}
                    className="text-xs font-medium text-[#6E7488] hover:text-[#B51F44] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div
        role="group"
        aria-label="Filter visual assets"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EEF1F8] p-1"
      >
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            filterCat === 'all' ? 'bg-[#151828] text-white' : 'text-[#4E5468] hover:text-[#151828]'
          }`}
        >
          All ({visuals.length})
        </button>
        {(Object.keys(CATEGORY_META) as WorkspaceCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filterCat === cat ? 'bg-[#151828] text-white' : 'text-[#4E5468] hover:text-[#151828]'
            }`}
          >
            {CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {visibleVisuals.length === 0 ? (
        <div className="rounded-2xl border border-[#D9DCE6] bg-white py-14 text-center">
          <p className="font-display text-lg font-bold text-[#151828]">No visuals in this area</p>
          <p className="mt-1 text-sm text-[#4E5468]">
            Switch back to All or upload a reference image above.
          </p>
        </div>
      ) : (
        <section aria-label="Moodboard gallery" className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleVisuals.map((item) => {
            const cat = CATEGORY_META[item.category];
            return (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-[#D9DCE6] bg-white flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setLightbox(item)}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-[#EEF1F8] cursor-pointer text-left"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </button>
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 text-xs text-[#4E5468]">
                      <span className="font-semibold" style={{ color: cat.textColor }}>
                        {cat.label}
                      </span>
                      <span className="tabular-nums">{item.aspectRatio}</span>
                    </div>
                    <h3 className="mt-0.5 truncate font-display text-lg font-bold text-[#151828]">
                      {item.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyPrompt(item.id, item.prompt)}
                      aria-label={`Copy prompt for ${item.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-4 w-4 text-[#00A878]" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <a
                      href={item.imageUrl}
                      download={`${item.title.toLowerCase().replace(/\s+/g, '-')}.jpg`}
                      aria-label={`Download ${item.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828]"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteVisual(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#FDECEF] hover:text-[#B51F44] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#151828]/75 p-4 backdrop-blur-[2px]"
          onClick={() => setLightbox(null)}
        >
          <div
            className="tactile-frame relative max-w-4xl w-full overflow-hidden rounded-2xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#D9DCE6] px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate font-display text-lg font-bold text-[#151828]">
                  {lightbox.title}
                </h3>
                <p className="text-xs text-[#4E5468]">
                  {CATEGORY_META[lightbox.category].label} {lightbox.aspectRatio}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close preview"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4E5468] hover:bg-[#EEF1F8] hover:text-[#151828] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[65vh] bg-[#F9FAFC] flex items-center justify-center overflow-hidden">
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-full object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-[#D9DCE6]">
              <p className="text-xs text-[#4E5468] max-w-xl leading-relaxed">{lightbox.prompt}</p>
              <button
                type="button"
                onClick={() => copyPrompt(lightbox.id, lightbox.prompt)}
                className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFBE0B] px-4 py-2 text-xs font-bold text-[#151828] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy prompt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
