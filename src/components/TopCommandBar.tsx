import { FileCode2, Moon, Sun } from 'lucide-react';
import type { CorridorId } from '../types/treasury.ts';

interface TopCommandBarProps {
  activeCorridor: CorridorId;
  onCorridorChange: (corridor: CorridorId) => void;
  apiMode: 'api' | 'simulation';
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenCompliance: () => void;
}

const CORRIDORS: Array<{ id: CorridorId; label: string }> = [
  { id: 'USD/PKR', label: 'USD → PKR' },
  { id: 'EUR/USD', label: 'EUR → USD' },
  { id: 'GBP/PKR', label: 'GBP → PKR' },
];

export function TopCommandBar({
  activeCorridor,
  onCorridorChange,
  apiMode,
  darkMode,
  onToggleTheme,
  onOpenCompliance,
}: TopCommandBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4 lg:px-6">
        {/* Zone 1: Brand wordmark + live environment connection telemetry */}
        <div className="flex min-w-0 items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-[var(--accent-text)]"
            >
              <rect x="2" y="2" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" />
              <path d="M5.5 12.5L8.5 9.5L11 11.5L14.5 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="14.5" cy="7.5" r="1.25" fill="currentColor" />
            </svg>
            <span className="heading-tight text-[15px] font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0">
              OmniFlow AI
            </span>
          </div>

          <span className="hidden h-4 w-px bg-[var(--border-subtle)] sm:block" aria-hidden="true" />

          <div
            className="hidden items-center gap-1.5 text-[11px] font-medium tracking-wide text-[var(--text-secondary)] sm:flex whitespace-nowrap shrink-0"
            title={
              apiMode === 'api'
                ? 'Connected to live Express Treasury API'
                : 'Backend unreachable; rendering Pakistan/South Asia seed data'
            }
          >
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  apiMode === 'api' ? 'var(--semantic-positive)' : 'var(--semantic-warning)',
              }}
              aria-hidden="true"
            />
            <span className="font-num uppercase">
              {apiMode === 'api' ? 'API: Connected' : 'Simulation Mode'}
            </span>
          </div>
        </div>

        {/* Zone 2: Corridor switcher */}
        <nav
          aria-label="Currency corridor selector"
          className="hidden items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 md:flex shrink-0"
        >
          {CORRIDORS.map((item) => {
            const active = activeCorridor === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onCorridorChange(item.id)}
                className={`btn-press min-h-[30px] rounded px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-num">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + Primary compliance schema action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="btn-press flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] shrink-0"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCompliance}
            className="btn-press flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
          >
            <FileCode2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span className="hidden sm:inline">ISO 20022 Schema</span>
            <span className="sm:hidden">pacs.008</span>
          </button>
        </div>
      </div>

      {/* Compact corridor switcher visible only on narrow mobile viewports */}
      <div className="flex items-center gap-1 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-1.5 md:hidden overflow-x-auto">
        {CORRIDORS.map((item) => {
          const active = activeCorridor === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onCorridorChange(item.id)}
              className={`btn-press min-h-[36px] flex-1 rounded px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <span className="font-num">{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
