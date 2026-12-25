import { useEffect, useState } from 'react';
import { Check, Copy, Download, ShieldCheck, X } from 'lucide-react';
import type { Iso20022Payload, LedgerTransaction } from '../types/treasury.ts';
import {
  TAX_BRACKETS,
  buildCompliancePayload,
  formatQuote,
  formatShortTimestamp,
  formatUsd,
} from '../utils/treasury.ts';

interface ComplianceDrawerProps {
  open: boolean;
  selectedTx: LedgerTransaction | null;
  transactions: LedgerTransaction[];
  openingBalanceUsd: number;
  onSelectTx: (tx: LedgerTransaction) => void;
  onClose: () => void;
}

type DrawerTab = 'pacs008' | 'camt053' | 'receipt';

export function ComplianceDrawer({
  open,
  selectedTx,
  transactions,
  openingBalanceUsd,
  onSelectTx,
  onClose,
}: ComplianceDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('pacs008');
  const [copied, setCopied] = useState(false);
  const [payload, setPayload] = useState<Iso20022Payload | null>(null);
  const [loading, setLoading] = useState(false);

  const tx = selectedTx ?? transactions[0] ?? null;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !tx) return;
    let cancelled = false;
    setLoading(true);
    setCopied(false);

    fetch(`/api/compliance/iso20022/${encodeURIComponent(tx.id)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Fallback'))))
      .then((data: Iso20022Payload) => {
        if (!cancelled) setPayload(data);
      })
      .catch(() => {
        if (!cancelled) setPayload(buildCompliancePayload(tx, openingBalanceUsd));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, tx, openingBalanceUsd]);

  if (!open || !tx) return null;

  const currentXml =
    activeTab === 'camt053'
      ? payload?.camt053Xml ?? ''
      : payload?.pacs008Xml ?? '';

  const handleCopy = async () => {
    try {
      const content = activeTab === 'receipt' ? `${tx.id}\nUETR: ${tx.uetr}\nHash: ${tx.txHash}\nSHA-256: ${tx.digestSha256}` : currentXml;
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadXml = () => {
    const filename = `${tx.id}-${activeTab === 'camt053' ? 'camt.053' : 'pacs.008'}.xml`;
    const blob = new Blob([currentXml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const bracket = TAX_BRACKETS[tx.taxBracket];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close compliance drawer"
        onClick={onClose}
        className="animate-backdrop-in fixed inset-0 bg-slate-950/40"
      />

      {/* Drawer Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ISO 20022 Compliance and Settlement Inspector"
        className="animate-drawer-in relative z-10 flex h-full w-full max-w-[600px] flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-text)]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              <span>ISO 20022 Compliance &amp; Settlement Inspector</span>
            </div>
            <h2 className="heading-tight mt-1 text-base font-semibold text-[var(--text-primary)] truncate">
              {tx.recipient}
            </h2>
            <p className="font-num mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {tx.id} · {tx.rail} · {formatShortTimestamp(tx.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          </button>
        </div>

        {/* Selector + Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-2 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0" role="tablist" aria-label="Payload view">
            {(
              [
                { id: 'pacs008', label: 'pacs.008 XML' },
                { id: 'camt053', label: 'camt.053' },
                { id: 'receipt', label: 'Receipt' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCopied(false);
                  }}
                  className={`btn-press min-h-[32px] rounded-md px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <label htmlFor="drawer-tx-select" className="sr-only">
            Select transaction record
          </label>
          <select
            id="drawer-tx-select"
            value={tx.id}
            onChange={(e) => {
              const next = transactions.find((item) => item.id === e.target.value);
              if (next) onSelectTx(next);
            }}
            className="font-num h-8 shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-[11px] text-[var(--text-primary)]"
          >
            {transactions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} · {formatUsd(item.grossAmountUsd)}
              </option>
            ))}
          </select>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6 text-center text-xs text-[var(--text-secondary)]">
              Generating compliance XML payload...
            </div>
          ) : activeTab === 'receipt' ? (
            <div className="space-y-4">
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  Settlement &amp; Tax Withholding Breakdown
                </h3>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-secondary)]">Gross Remittance</dt>
                    <dd className="font-num font-medium text-[var(--text-primary)]">
                      {formatUsd(tx.grossAmountUsd)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-secondary)]">
                      Tax Withheld ({bracket.shortLabel} · {bracket.statute})
                    </dt>
                    <dd className="font-num text-[var(--semantic-warning)]">
                      −{formatUsd(tx.taxWithheldUsd)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--text-secondary)]">Rail Fee ({tx.rail})</dt>
                    <dd className="font-num text-[var(--text-primary)]">
                      −{formatUsd(tx.railFeeUsd)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                    <dt className="font-semibold text-[var(--text-primary)]">Net Disbursed</dt>
                    <dd className="font-num font-semibold text-[var(--semantic-positive)]">
                      {formatUsd(tx.netDisbursementUsd)} ({formatQuote(tx.netQuoteAmount, tx.quoteCurrency)})
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  Cryptographic &amp; Network Verification
                </h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[11px] text-[var(--text-secondary)]">UETR (ISO 20022)</dt>
                    <dd className="font-num mt-0.5 break-all text-[var(--text-primary)]">
                      {tx.uetr}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--text-secondary)]">
                      {tx.rail === 'Polygon USDC' ? 'Polygon PoS Tx Hash' : 'SWIFT GPI Reference'}
                    </dt>
                    <dd className="font-num mt-0.5 break-all text-[var(--text-primary)]">
                      {tx.txHash}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--text-secondary)]">Beneficiary IBAN / Wallet</dt>
                    <dd className="font-num mt-0.5 break-all text-[var(--text-primary)]">
                      {tx.ibanOrWallet}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--text-secondary)]">SHA-256 Receipt Digest</dt>
                    <dd className="font-num mt-0.5 break-all text-[var(--text-secondary)]">
                      {tx.digestSha256}
                    </dd>
                  </div>
                </dl>
              </div>

              {tx.note && (
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                  <strong className="font-semibold text-[var(--text-primary)]">Audit Note:</strong>{' '}
                  {tx.note}
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                <span className="font-num">
                  {activeTab === 'camt053' ? 'camt.053.001.08' : 'pacs.008.001.08'}
                </span>
                <span>UTF-8 · XML Schema Validated</span>
              </div>
              <pre className="font-num max-h-[calc(100vh-280px)] overflow-auto p-3.5 text-[11px] leading-relaxed text-[var(--text-primary)]">
                {currentXml}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-3">
          <span className="text-[11px] text-[var(--text-secondary)]">
            SBP PRC &amp; Section 154A compliant
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="btn-press flex min-h-[36px] items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--semantic-positive)]" strokeWidth={1.5} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {activeTab === 'receipt' ? 'Copy Digest' : 'Copy XML'}
                </>
              )}
            </button>
            {activeTab !== 'receipt' && (
              <button
                type="button"
                onClick={handleDownloadXml}
                className="btn-press flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                Download XML
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
