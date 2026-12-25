import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { AlertCircle, ChevronDown, ChevronRight, CornerDownLeft, Loader2, RotateCcw } from 'lucide-react';
import type { AgentMessage, AgentToolTrace, CorridorId } from '../types/treasury.ts';

interface FinanceOpsAgentProps {
  messages: AgentMessage[];
  activeCorridor: CorridorId;
  loading: boolean;
  onSendCommand: (command: string) => Promise<void>;
  onResetChat: () => void;
}

const SUGGESTED_PROMPTS = [
  'Schedule $2,000 to Lahore Dev Team when USD/PKR >= 280',
  'Compare USDC Polygon vs. SWIFT fee slippage for $15k',
  'Calculate PSEB 154A tax withholding on $8,500',
];

function ToolTraceRow({ trace }: { trace: AgentToolTrace }) {
  const [expanded, setExpanded] = useState(false);
  const mutated = trace.result.staged === true || trace.result.armed === true;

  return (
    <div className="animate-trace-in rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] hover:bg-[var(--bg-subtle)]"
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {expanded ? (
            <ChevronDown className="h-3 w-3 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.5} />
          ) : (
            <ChevronRight className="h-3 w-3 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.5} />
          )}
          <span className="font-num font-semibold text-[var(--accent-primary)] truncate">
            {trace.name}
          </span>
        </div>
        <span
          className="shrink-0 font-num text-[10px] font-medium"
          style={{
            color: mutated ? 'var(--semantic-positive)' : 'var(--text-secondary)',
          }}
        >
          {trace.result.armed === true
            ? 'RULE ARMED'
            : trace.result.staged === true
              ? 'LEDGER STAGED'
              : 'OK'}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2 text-[10.5px]">
          <div className="font-medium text-[var(--text-secondary)]">Arguments</div>
          <pre className="font-num mt-0.5 overflow-x-auto whitespace-pre-wrap break-words text-[var(--text-primary)]">
            {JSON.stringify(trace.args, null, 2)}
          </pre>
          <div className="mt-2 font-medium text-[var(--text-secondary)]">Result</div>
          <pre className="font-num mt-0.5 overflow-x-auto whitespace-pre-wrap break-words text-[var(--text-primary)]">
            {JSON.stringify(trace.result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export function FinanceOpsAgent({
  messages,
  activeCorridor,
  loading,
  onSendCommand,
  onResetChat,
}: FinanceOpsAgentProps) {
  const [input, setInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading]);

  const submitCommand = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setValidationError('Enter a treasury instruction (for example, an FX rate check or transfer trigger).');
      return;
    }
    setValidationError(null);
    setInput('');
    await onSendCommand(trimmed);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    void submitCommand(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!loading) {
        void submitCommand(input);
      }
    }
  };

  return (
    <aside
      aria-label="Finance Ops AI Agent"
      className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3 shrink-0">
        <div className="min-w-0">
          <h2 className="heading-tight text-[14px] font-semibold text-[var(--text-primary)]">
            Finance Ops Agent
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            Gemini Flash · Tool-calling · <span className="font-num">{activeCorridor}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onResetChat}
          aria-label="Reset conversation"
          className="btn-press flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
        >
          <RotateCcw className="h-3 w-3 shrink-0" strokeWidth={1.5} />
          Clear
        </button>
      </div>

      {/* Scrollable Conversation Stream */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 min-h-[280px]">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`animate-trace-in flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {isUser ? 'Treasury Desk' : 'OmniFlow Agent'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-num">{msg.timestamp}</span>
              </div>

              {msg.error ? (
                <div
                  role="alert"
                  className="flex w-full items-start gap-2 rounded-md border border-[var(--semantic-danger)]/35 bg-[var(--semantic-danger-bg)] px-3 py-2.5 text-xs text-[var(--semantic-danger)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span className="leading-relaxed">{msg.error}</span>
                </div>
              ) : (
                <div
                  className={`max-w-[96%] rounded-md border px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {msg.text}
                </div>
              )}

              {msg.traces && msg.traces.length > 0 && (
                <div className="w-full space-y-1 pt-0.5">
                  <div className="text-[10.5px] font-medium text-[var(--text-secondary)]">
                    Tool-Call Trace ({msg.traces.length})
                  </div>
                  {msg.traces.map((trace) => (
                    <ToolTraceRow key={trace.id} trace={trace} />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-[var(--accent-primary)]" strokeWidth={1.5} />
            <span>Executing treasury tool calls...</span>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Suggested One-Click Prompt Chips + Command Form */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 p-3 shrink-0 rounded-b-lg">
        <div className="mb-2 text-[10.5px] font-medium text-[var(--text-secondary)]">
          Quick Treasury Commands
        </div>
        <div className="mb-2.5 flex flex-col gap-1.5">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void submitCommand(prompt)}
              className="btn-press min-h-[34px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-1.5">
          <label htmlFor="agent-command-input" className="sr-only">
            Natural language treasury command
          </label>
          <textarea
            id="agent-command-input"
            rows={2}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (validationError) setValidationError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Issue a remittance, FX trigger, or tax check..."
            className="w-full resize-none rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
          />

          {validationError && (
            <p role="alert" className="text-[11px] font-medium text-[var(--semantic-danger)]">
              {validationError}
            </p>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-[var(--text-secondary)]">
              Enter to send · Shift+Enter for newline
            </span>
            <button
              type="submit"
              disabled={loading}
              className="btn-press flex min-h-[36px] min-w-[92px] items-center justify-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" strokeWidth={1.5} />
              ) : (
                <>
                  <span>Dispatch</span>
                  <CornerDownLeft className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </aside>
  );
}
