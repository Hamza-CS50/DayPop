import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import type {
  CorridorId,
  FxCorridor,
  SettlementRail,
  TaxBracketId,
} from '../types/treasury.ts';
import {
  TAX_BRACKET_LIST,
  calculateTaxWithholding,
  computeRailFee,
  formatQuote,
  formatUsd,
  roundMoney,
  validateTransferInput,
} from '../utils/treasury.ts';

interface StageTransferModalProps {
  open: boolean;
  mode: 'transfer' | 'rule';
  activeCorridor: FxCorridor;
  corridors: Record<CorridorId, FxCorridor>;
  onClose: () => void;
  onSubmitTransfer: (payload: {
    recipient: string;
    location: string;
    corridor: CorridorId;
    grossAmountUsd: number;
    rail: SettlementRail;
    taxBracket: TaxBracketId;
    note: string;
  }) => Promise<void>;
  onSubmitRule: (payload: {
    recipient: string;
    corridor: CorridorId;
    amountUsd: number;
    operator: '>=' | '<=';
    targetRate: number;
    rail: SettlementRail;
    taxBracket: TaxBracketId;
  }) => Promise<void>;
}

export function StageTransferModal({
  open,
  mode,
  activeCorridor,
  corridors,
  onClose,
  onSubmitTransfer,
  onSubmitRule,
}: StageTransferModalProps) {
  const [formMode, setFormMode] = useState<'transfer' | 'rule'>(mode);
  const [recipient, setRecipient] = useState('');
  const [location, setLocation] = useState('Lahore, PK');
  const [corridorId, setCorridorId] = useState<CorridorId>(activeCorridor.id);
  const [amountStr, setAmountStr] = useState('5000');
  const [rail, setRail] = useState<SettlementRail>('Polygon USDC');
  const [taxBracket, setTaxBracket] = useState<TaxBracketId>('pseb_154a_1');
  const [operator, setOperator] = useState<'>=' | '<='>('>=');
  const [targetRateStr, setTargetRateStr] = useState(
    String(activeCorridor.defaultThreshold)
  );
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormMode(mode);
    setCorridorId(activeCorridor.id);
    setTargetRateStr(String(activeCorridor.defaultThreshold));
    setErrors({});
  }, [open, mode, activeCorridor]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const corridor = corridors[corridorId];
  const amountNum = Number(amountStr);
  const targetNum = Number(targetRateStr);
  const safePreviewAmount = Number.isFinite(amountNum) && amountNum > 0 ? amountNum : 0;
  const previewRate =
    formMode === 'rule' && Number.isFinite(targetNum) && targetNum > 0
      ? targetNum
      : corridor.spotRate;
  const taxPreview = calculateTaxWithholding(safePreviewAmount, taxBracket, previewRate);
  const railFeeUsd = computeRailFee(safePreviewAmount, rail);
  const netUsd = roundMoney(Math.max(0, safePreviewAmount - taxPreview.taxWithheldUsd - railFeeUsd));
  const netQuote = roundMoney(netUsd * previewRate);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateTransferInput({
      recipient,
      grossAmountUsd: amountNum,
      targetRate: formMode === 'rule' ? targetNum : undefined,
      rail,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      if (formMode === 'transfer') {
        await onSubmitTransfer({
          recipient: recipient.trim(),
          location: location.trim() || 'Lahore, PK',
          corridor: corridorId,
          grossAmountUsd: amountNum,
          rail,
          taxBracket,
          note: note.trim(),
        });
      } else {
        await onSubmitRule({
          recipient: recipient.trim(),
          corridor: corridorId,
          amountUsd: amountNum,
          operator,
          targetRate: targetNum,
          rail,
          taxBracket,
        });
      }
      setRecipient('');
      setNote('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="animate-backdrop-in fixed inset-0 bg-slate-950/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={formMode === 'transfer' ? 'Stage remittance' : 'Arm FX trigger rule'}
        className="animate-modal-in relative z-10 w-full max-w-[520px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h2 className="heading-tight text-[15px] font-semibold text-[var(--text-primary)]">
            {formMode === 'transfer' ? 'Stage Remittance' : 'Arm Autonomous FX Trigger'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4 p-5">
          {/* Mode Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => {
                setFormMode('transfer');
                setErrors({});
              }}
              className={`btn-press min-h-[34px] rounded text-xs font-medium ${
                formMode === 'transfer'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Stage Transfer
            </button>
            <button
              type="button"
              onClick={() => {
                setFormMode('rule');
                setErrors({});
              }}
              className={`btn-press min-h-[34px] rounded text-xs font-medium ${
                formMode === 'rule'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              FX Trigger Rule
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="modal-recipient"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Beneficiary / Contractor Name
              </label>
              <input
                id="modal-recipient"
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g., Lahore Dev Team"
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
              />
              {errors.recipient && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-[var(--semantic-danger)]">
                  {errors.recipient}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="modal-amount"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Gross Amount (USD)
              </label>
              <input
                id="modal-amount"
                type="number"
                step="100"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="font-num h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
              />
              {errors.grossAmountUsd && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-[var(--semantic-danger)]">
                  {errors.grossAmountUsd}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="modal-corridor"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Corridor
              </label>
              <select
                id="modal-corridor"
                value={corridorId}
                onChange={(e) => {
                  const next = e.target.value as CorridorId;
                  setCorridorId(next);
                  setTargetRateStr(String(corridors[next].defaultThreshold));
                }}
                className="font-num h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                <option value="USD/PKR">USD/PKR</option>
                <option value="EUR/USD">EUR/USD</option>
                <option value="GBP/PKR">GBP/PKR</option>
              </select>
            </div>

            {formMode === 'rule' ? (
              <>
                <div>
                  <label
                    htmlFor="modal-operator"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Trigger Condition
                  </label>
                  <select
                    id="modal-operator"
                    value={operator}
                    onChange={(e) => setOperator(e.target.value as '>=' | '<=')}
                    className="font-num h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value=">=">Rate &gt;= Target</option>
                    <option value="<=">Rate &lt;= Target</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="modal-target-rate"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Target FX Rate ({corridor.quote})
                  </label>
                  <input
                    id="modal-target-rate"
                    type="number"
                    step={corridorId === 'EUR/USD' ? '0.001' : '0.1'}
                    value={targetRateStr}
                    onChange={(e) => setTargetRateStr(e.target.value)}
                    className="font-num h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
                  />
                  {errors.targetRate && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-[var(--semantic-danger)]">
                      {errors.targetRate}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div>
                <label
                  htmlFor="modal-location"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Beneficiary City
                </label>
                <input
                  id="modal-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
                />
              </div>
            )}

            <div className={formMode === 'rule' ? 'sm:col-span-2' : ''}>
              <label
                htmlFor="modal-rail"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Settlement Rail
              </label>
              <select
                id="modal-rail"
                value={rail}
                onChange={(e) => setRail(e.target.value as SettlementRail)}
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                <option value="Polygon USDC">Polygon USDC (Gas + 0.28% spread)</option>
                <option value="ISO 20022 pacs.008">ISO 20022 pacs.008 ($28 + 1.35% spread)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="modal-tax-bracket"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Tax Withholding Bracket
              </label>
              <select
                id="modal-tax-bracket"
                value={taxBracket}
                onChange={(e) => setTaxBracket(e.target.value as TaxBracketId)}
                className="h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              >
                {TAX_BRACKET_LIST.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            {formMode === 'transfer' && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="modal-note"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Compliance Memo (optional)
                </label>
                <input
                  id="modal-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Purpose code or payroll cycle note"
                  className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>

          {/* Live Tax & Net Disbursement Preview */}
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">
                Withholding ({taxPreview.bracket.shortLabel})
              </span>
              <span className="font-num font-medium text-[var(--semantic-warning)]">
                −{formatUsd(taxPreview.taxWithheldUsd)}
              </span>
            </div>
            <div className="mt-1 flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">Rail Fee ({rail})</span>
              <span className="font-num text-[var(--text-primary)]">−{formatUsd(railFeeUsd)}</span>
            </div>
            <div className="mt-2 flex justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
              <span className="font-semibold text-[var(--text-primary)]">Net Disbursement</span>
              <span className="font-num font-semibold text-[var(--text-primary)]">
                {formatUsd(netUsd)} · {formatQuote(netQuote, corridor.quote)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-press min-h-[36px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-press flex min-h-[36px] min-w-[130px] items-center justify-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" strokeWidth={1.5} />
              ) : formMode === 'transfer' ? (
                'Stage Remittance'
              ) : (
                'Arm Trigger Rule'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
