import { Pause, Play, Plus, Trash2 } from 'lucide-react';
import type { HedgingRule } from '../types/treasury.ts';
import { TAX_BRACKETS, formatRate, formatUsd } from '../utils/treasury.ts';

interface HedgingRulesPanelProps {
  rules: HedgingRule[];
  onToggleRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
  onAddRule: () => void;
}

export function HedgingRulesPanel({
  rules,
  onToggleRule,
  onDeleteRule,
  onAddRule,
}: HedgingRulesPanelProps) {
  return (
    <section
      id="hedging-rules-section"
      aria-label="Autonomous hedging rules"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="heading-tight text-[13px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
            Autonomous FX Triggers
          </h2>
          <span className="font-num text-[11px] text-[var(--text-secondary)]">
            · {rules.filter((r) => r.status === 'Armed').length} armed
          </span>
        </div>
        <button
          type="button"
          onClick={onAddRule}
          className="btn-press flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          New Trigger
        </button>
      </div>

      {rules.length === 0 ? (
        <div className="px-4 py-5 text-center">
          <p className="text-xs text-[var(--text-secondary)]">
            No autonomous FX hedging triggers are configured.
          </p>
          <button
            type="button"
            onClick={onAddRule}
            className="btn-press mt-2.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            Create First Trigger
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {rules.map((rule) => {
            const armed = rule.status === 'Armed';
            return (
              <li
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {rule.recipient}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">·</span>
                    <span className="font-num text-xs font-medium text-[var(--accent-text)]">
                      {rule.corridor} {rule.operator} {formatRate(rule.targetRate, rule.corridor)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--text-secondary)]">
                    <span className="font-num text-[var(--text-primary)]">
                      {formatUsd(rule.amountUsd)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rule.rail}</span>
                    <span aria-hidden="true">·</span>
                    <span>{TAX_BRACKETS[rule.taxBracket].shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      style={{
                        color: armed ? 'var(--semantic-positive)' : 'var(--text-secondary)',
                      }}
                      className="font-medium"
                    >
                      {rule.status}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleRule(rule.id)}
                    aria-label={`${armed ? 'Pause' : 'Resume'} trigger rule for ${rule.recipient}`}
                    className="btn-press flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {armed ? (
                      <>
                        <Pause className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        Arm
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRule(rule.id)}
                    aria-label={`Delete trigger rule for ${rule.recipient}`}
                    className="btn-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--semantic-danger)] hover:text-[var(--semantic-danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
