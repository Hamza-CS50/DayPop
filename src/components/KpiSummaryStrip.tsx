import type { FxCorridor, VolatilityMetrics } from '../types/treasury.ts';
import { formatRate, formatUsd } from '../utils/treasury.ts';

interface KpiSummaryStripProps {
  totalLiquidityUsd: number;
  totalLiquidityPkrEquiv: number;
  activeCorridor: FxCorridor;
  volatility: VolatilityMetrics;
  reservedTaxUsd: number;
  armedRulesCount: number;
  totalRulesCount: number;
  onJumpToRules: () => void;
}

export function KpiSummaryStrip({
  totalLiquidityUsd,
  totalLiquidityPkrEquiv,
  activeCorridor,
  volatility,
  reservedTaxUsd,
  armedRulesCount,
  totalRulesCount,
  onJumpToRules,
}: KpiSummaryStripProps) {
  const volatilityColor =
    volatility.band === 'High'
      ? 'var(--semantic-danger)'
      : volatility.band === 'Moderate'
        ? 'var(--semantic-warning)'
        : 'var(--semantic-positive)';

  const changeColor =
    activeCorridor.change24hPct >= 0
      ? 'var(--semantic-positive)'
      : 'var(--semantic-danger)';

  return (
    <section
      aria-label="Treasury summary metrics"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      <div className="mx-auto grid max-w-[1600px] grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Total Multi-Currency Liquidity */}
        <div className="border-b border-r border-[var(--border-subtle)] px-4 py-3.5 lg:border-b-0 lg:px-6">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Total Multi-Currency Liquidity
          </div>
          <div
            data-testid="kpi-liquidity"
            className="font-num heading-tight mt-1 text-[20px] font-semibold leading-tight text-[var(--text-primary)] lg:text-[22px]"
          >
            {formatUsd(totalLiquidityUsd)}
          </div>
          <div className="font-num mt-1 truncate text-[11px] text-[var(--text-secondary)]">
            PKR {Math.round(totalLiquidityPkrEquiv).toLocaleString('en-US')} equiv.
          </div>
        </div>

        {/* Metric 2: Live Spot Rate & 7-Day Volatility Index */}
        <div className="border-b border-[var(--border-subtle)] px-4 py-3.5 lg:border-b-0 lg:border-r lg:px-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
              Live Spot ({activeCorridor.id})
            </span>
            <span
              className="font-num text-[11px] font-medium shrink-0"
              style={{ color: changeColor }}
            >
              {activeCorridor.change24hPct >= 0 ? '+' : ''}
              {activeCorridor.change24hPct.toFixed(2)}%
            </span>
          </div>
          <div
            data-testid="kpi-spot"
            className="font-num heading-tight mt-1 text-[20px] font-semibold leading-tight text-[var(--text-primary)] lg:text-[22px]"
          >
            {formatRate(activeCorridor.spotRate, activeCorridor.id)}{' '}
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {activeCorridor.quote}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: volatilityColor }}
              aria-hidden="true"
            />
            <span className="truncate">
              7D Vol:{' '}
              <span className="font-num font-medium text-[var(--text-primary)]">
                {volatility.volatilityIndexPct.toFixed(2)}%
              </span>{' '}
              · {volatility.band}
            </span>
          </div>
        </div>

        {/* Metric 3: Reserved Tax Withholding */}
        <div className="border-r border-[var(--border-subtle)] px-4 py-3.5 lg:px-6">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Reserved Tax Withholding
          </div>
          <div
            data-testid="kpi-tax"
            className="font-num heading-tight mt-1 text-[20px] font-semibold leading-tight text-[var(--text-primary)] lg:text-[22px]"
          >
            {formatUsd(reservedTaxUsd)}
          </div>
          <div className="mt-1 truncate text-[11px] text-[var(--text-secondary)]">
            PSEB Sec 154A · 1.0% default escrow
          </div>
        </div>

        {/* Metric 4: Active Autonomous Hedging Rules */}
        <div className="px-4 py-3.5 lg:px-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              <span className="sm:hidden">FX Triggers</span>
              <span className="hidden sm:inline">Autonomous Hedging Rules</span>
            </span>
            <button
              type="button"
              onClick={onJumpToRules}
              className="text-[11px] font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0"
            >
              Manage
            </button>
          </div>
          <div
            data-testid="kpi-rules"
            className="font-num heading-tight mt-1 text-[20px] font-semibold leading-tight text-[var(--text-primary)] lg:text-[22px]"
          >
            {armedRulesCount}{' '}
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {armedRulesCount === 1 ? 'Rule Armed' : 'Rules Armed'}
            </span>
          </div>
          <div className="mt-1 truncate text-[11px] text-[var(--text-secondary)]">
            <span className="font-num">{totalRulesCount}</span> total configured triggers
          </div>
        </div>
      </div>
    </section>
  );
}
