import { useMemo, useState } from 'react';
import { ChevronDown, FileText, Plus, Search, X } from 'lucide-react';
import type { LedgerTransaction, SettlementRail, TxStatus } from '../types/treasury.ts';
import { TAX_BRACKETS, formatQuote, formatUsd } from '../utils/treasury.ts';

interface LedgerTableProps {
  transactions: LedgerTransaction[];
  onInspectPayload: (tx: LedgerTransaction) => void;
  onOpenStageTransfer: () => void;
}

export function LedgerTable({
  transactions,
  onInspectPayload,
  onOpenStageTransfer,
}: LedgerTableProps) {
  const [search, setSearch] = useState('');
  const [railFilter, setRailFilter] = useState<'all' | SettlementRail>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TxStatus>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (railFilter !== 'all' && tx.rail !== railFilter) return false;
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.recipient.toLowerCase().includes(q) ||
        tx.location.toLowerCase().includes(q) ||
        tx.corridor.toLowerCase().includes(q) ||
        tx.rail.toLowerCase().includes(q)
      );
    });
  }, [transactions, search, railFilter, statusFilter]);

  const hasFilters = search.trim().length > 0 || railFilter !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setRailFilter('all');
    setStatusFilter('all');
  };

  const statusColor = (status: TxStatus) => {
    if (status === 'Settled') return 'var(--semantic-positive)';
    if (status === 'Failed') return 'var(--semantic-danger)';
    return 'var(--semantic-warning)';
  };

  return (
    <section
      aria-label="Automated remittance and audit ledger"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {/* Header & Filter Bar */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="heading-tight text-[14px] font-semibold text-[var(--text-primary)]">
              Automated Remittance &amp; Audit Ledger
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Showing <span className="font-num text-[var(--text-primary)]">{filtered.length}</span>{' '}
              of <span className="font-num text-[var(--text-primary)]">{transactions.length}</span>{' '}
              settlements · PSEB Section 154A withholding auto-calculated
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenStageTransfer}
            className="btn-press flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            Stage Remittance
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <label htmlFor="ledger-search" className="sr-only">
              Search recipient, ID, or corridor
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              id="ledger-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter recipient, TX ID, corridor..."
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
            />
          </div>

          <div className="relative shrink-0">
            <label htmlFor="rail-filter" className="sr-only">
              Filter by settlement rail
            </label>
            <select
              id="rail-filter"
              value={railFilter}
              onChange={(e) => setRailFilter(e.target.value as 'all' | SettlementRail)}
              className="h-9 appearance-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pl-3 pr-8 text-xs text-[var(--text-primary)]"
            >
              <option value="all">All Rails</option>
              <option value="ISO 20022 pacs.008">ISO 20022 pacs.008</option>
              <option value="Polygon USDC">Polygon USDC</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>

          <div className="relative shrink-0">
            <label htmlFor="status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | TxStatus)}
              className="h-9 appearance-none rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pl-3 pr-8 text-xs text-[var(--text-primary)]"
            >
              <option value="all">All Statuses</option>
              <option value="Settled">Settled</option>
              <option value="Escrowed">Escrowed</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-press flex h-9 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Responsive Horizontally Scrollable Table */}
      <div className="overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No matching remittances found
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Adjust your search terms or reset active rail and status filters to view audit records.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-press mt-3 inline-flex min-h-[36px] items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                <th scope="col" className="px-4 py-2.5">Recipient / Contractor</th>
                <th scope="col" className="px-3 py-2.5 text-right">Gross (USD)</th>
                <th scope="col" className="px-3 py-2.5">Settlement Rail</th>
                <th scope="col" className="px-3 py-2.5 text-right">Tax Withheld</th>
                <th scope="col" className="px-3 py-2.5 text-right">Net Disbursement</th>
                <th scope="col" className="px-3 py-2.5">Status</th>
                <th scope="col" className="px-4 py-2.5 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {filtered.map((tx) => {
                const bracket = TAX_BRACKETS[tx.taxBracket];
                return (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {tx.recipient}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <span className="font-num">{tx.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tx.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num">{tx.corridor}</span>
                      </div>
                    </td>

                    <td className="font-num px-3 py-2.5 text-right font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {formatUsd(tx.grossAmountUsd)}
                    </td>

                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="text-[var(--text-primary)] font-medium">{tx.rail}</div>
                      <div className="font-num text-[11px] text-[var(--text-secondary)]">
                        Fee {formatUsd(tx.railFeeUsd)}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="font-num font-medium text-[var(--text-primary)]">
                        {formatUsd(tx.taxWithheldUsd)}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {bracket.shortLabel}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="font-num font-semibold text-[var(--text-primary)]">
                        {formatUsd(tx.netDisbursementUsd)}
                      </div>
                      <div className="font-num text-[11px] text-[var(--text-secondary)]">
                        {formatQuote(tx.netQuoteAmount, tx.quoteCurrency)}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: statusColor(tx.status) }}
                      >
                        {tx.status}
                      </span>
                    </td>

                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectPayload(tx)}
                        aria-label={`Inspect ISO 20022 payload for ${tx.id}`}
                        className="btn-press inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                        Inspect Payload
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
