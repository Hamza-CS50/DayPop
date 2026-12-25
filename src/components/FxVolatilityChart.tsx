import { useState } from 'react';
import { ArrowRightLeft, TrendingUp } from 'lucide-react';
import type { FxCorridor, VolatilityMetrics } from '../types/treasury.ts';
import {
  compareSettlementRails,
  formatQuote,
  formatRate,
  formatUsd,
} from '../utils/treasury.ts';

interface FxVolatilityChartProps {
  corridor: FxCorridor;
  volatility: VolatilityMetrics;
  targetThreshold: number;
  onThresholdChange: (value: number) => void;
  onOpenStageRule: () => void;
}

export function FxVolatilityChart({
  corridor,
  volatility,
  targetThreshold,
  onThresholdChange,
  onOpenStageRule,
}: FxVolatilityChartProps) {
  const [viewMode, setViewMode] = useState<'spot' | 'compare'>('spot');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [thresholdInput, setThresholdInput] = useState<string>(
    formatRate(targetThreshold, corridor.id)
  );
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [compareAmountStr, setCompareAmountStr] = useState<string>('15000');
  const [compareError, setCompareError] = useState<string | null>(null);

  // Sync threshold input when corridor switches
  const [lastCorridorId, setLastCorridorId] = useState(corridor.id);
  if (lastCorridorId !== corridor.id) {
    setLastCorridorId(corridor.id);
    setThresholdInput(formatRate(targetThreshold, corridor.id));
    setThresholdError(null);
    setHoveredIdx(null);
  }

  const handleThresholdApply = (raw: string) => {
    setThresholdInput(raw);
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setThresholdError('Enter a positive FX target rate.');
      return;
    }
    setThresholdError(null);
    onThresholdChange(parsed);
  };

  const stepAmount = corridor.id === 'EUR/USD' ? 0.002 : 0.5;
  const adjustThreshold = (delta: number) => {
    const next = Math.max(
      stepAmount,
      Number((targetThreshold + delta).toFixed(corridor.decimals))
    );
    setThresholdInput(next.toFixed(corridor.decimals));
    setThresholdError(null);
    onThresholdChange(next);
  };

  // SVG chart dimensions
  const width = 860;
  const height = 224;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const seriesRates = corridor.series.map((p) => p.rate);
  const allVals = [...seriesRates, targetThreshold];
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const padY = Math.max((rawMax - rawMin) * 0.18, corridor.id === 'EUR/USD' ? 0.002 : 0.4);
  const minVal = rawMin - padY;
  const maxVal = rawMax + padY;
  const span = Math.max(maxVal - minVal, 0.0001);

  const getX = (idx: number) =>
    padLeft + (idx / Math.max(corridor.series.length - 1, 1)) * plotW;
  const getY = (val: number) => padTop + (1 - (val - minVal) / span) * plotH;

  const linePath = corridor.series
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.rate).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${getX(corridor.series.length - 1).toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const thresholdY = getY(targetThreshold);
  const yTicks = [0, 0.33, 0.66, 1].map((t) => maxVal - t * span);

  const hoveredPoint = hoveredIdx !== null ? corridor.series[hoveredIdx] : null;
  const compareAmountNum = Number(compareAmountStr);
  const validCompareAmount =
    Number.isFinite(compareAmountNum) && compareAmountNum > 0 ? compareAmountNum : 0;
  const railComparison = compareSettlementRails(validCompareAmount, corridor.spotRate);

  const recTone =
    volatility.recommendation === 'Convert'
      ? { color: 'var(--semantic-positive)', bg: 'var(--semantic-positive-bg)' }
      : volatility.recommendation === 'Hold'
        ? { color: 'var(--semantic-warning)', bg: 'var(--semantic-warning-bg)' }
        : { color: 'var(--accent-text)', bg: 'var(--accent-soft)' };

  return (
    <section
      aria-label="Live FX and volatility monitor"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="min-w-0">
          <h2 className="heading-tight text-[14px] font-semibold text-[var(--text-primary)]">
            {viewMode === 'spot'
              ? `${corridor.id} 7-Day Spot & Volatility Band`
              : `${corridor.id} Settlement Rail Cost Comparison`}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            7D Mean{' '}
            <span className="font-num text-[var(--text-primary)]">
              {formatRate(volatility.mean, corridor.id)}
            </span>{' '}
            · Range{' '}
            <span className="font-num text-[var(--text-primary)]">
              {formatRate(volatility.min, corridor.id)}–{formatRate(volatility.max, corridor.id)}
            </span>{' '}
            · Realized Vol{' '}
            <span className="font-num text-[var(--text-primary)]">
              {volatility.volatilityIndexPct.toFixed(2)}%
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 shrink-0">
          <button
            type="button"
            aria-pressed={viewMode === 'spot'}
            onClick={() => setViewMode('spot')}
            className={`btn-press flex min-h-[30px] items-center gap-1.5 rounded px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              viewMode === 'spot'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            7D Spot
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'compare'}
            onClick={() => setViewMode('compare')}
            className={`btn-press flex min-h-[30px] items-center gap-1.5 rounded px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              viewMode === 'compare'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            Rail Fees
          </button>
        </div>
      </div>

      {viewMode === 'spot' ? (
        <div className="p-4">
          {/* Interactive threshold controls */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="target-threshold-input"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Execution Target ({corridor.quote}):
              </label>
              <div className="flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                <button
                  type="button"
                  onClick={() => adjustThreshold(-stepAmount)}
                  aria-label="Decrease target threshold"
                  className="btn-press h-8 w-8 rounded-l-md text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  −
                </button>
                <input
                  id="target-threshold-input"
                  type="number"
                  step={stepAmount}
                  value={thresholdInput}
                  onChange={(e) => handleThresholdApply(e.target.value)}
                  className="font-num h-8 w-24 border-x border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-center text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => adjustThreshold(stepAmount)}
                  aria-label="Increase target threshold"
                  className="btn-press h-8 w-8 rounded-r-md text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  +
                </button>
              </div>
              {thresholdError && (
                <span className="text-xs font-medium text-[var(--semantic-danger)]">
                  {thresholdError}
                </span>
              )}
            </div>

            {hoveredPoint ? (
              <div className="font-num text-xs text-[var(--text-secondary)]">
                {hoveredPoint.label}:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {formatRate(hoveredPoint.rate, corridor.id)} {corridor.quote}
                </strong>{' '}
                ({hoveredPoint.rate >= targetThreshold ? 'Above' : 'Below'} target by{' '}
                {Math.abs(hoveredPoint.rate - targetThreshold).toFixed(corridor.decimals)})
              </div>
            ) : (
              <div className="text-xs text-[var(--text-secondary)]">
                Hover chart nodes to inspect daily close and threshold spread
              </div>
            )}
          </div>

          {/* SVG Line Chart */}
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label={`7-day FX trend chart for ${corridor.id}`}
              className="block h-auto w-full"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="fxAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-area-start)" />
                  <stop offset="100%" stopColor="var(--chart-area-end)" />
                </linearGradient>
              </defs>

              {/* Horizontal gridlines + Y-axis labels */}
              {yTicks.map((tick, idx) => {
                const y = getY(tick);
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="var(--chart-grid)"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--text-secondary)"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                    >
                      {tick.toFixed(corridor.decimals)}
                    </text>
                  </g>
                );
              })}

              {/* Target Execution Threshold Line */}
              <line
                x1={padLeft}
                y1={thresholdY}
                x2={width - padRight}
                y2={thresholdY}
                stroke="var(--semantic-warning)"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              <text
                x={width - padRight}
                y={Math.max(padTop + 10, thresholdY - 6)}
                textAnchor="end"
                fill="var(--semantic-warning)"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                TARGET {formatRate(targetThreshold, corridor.id)}
              </text>

              {/* Area and Line */}
              <path d={areaPath} fill="url(#fxAreaGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="var(--accent-text)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* X-axis labels & interactive hover targets */}
              {corridor.series.map((pt, i) => {
                const x = getX(i);
                const y = getY(pt.rate);
                const isActive =
                  hoveredIdx === i || (hoveredIdx === null && i === corridor.series.length - 1);
                return (
                  <g
                    key={pt.date}
                    onMouseEnter={() => setHoveredIdx(i)}
                    style={{ cursor: 'crosshair' }}
                  >
                    <rect
                      x={x - plotW / (corridor.series.length * 2)}
                      y={padTop}
                      width={plotW / corridor.series.length}
                      height={plotH + padBottom}
                      fill="transparent"
                    />
                    {isActive && (
                      <line
                        x1={x}
                        y1={padTop}
                        x2={x}
                        y2={padTop + plotH}
                        stroke="var(--border-strong)"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isActive ? 4.5 : 3.25}
                      fill={isActive ? 'var(--accent-text)' : 'var(--bg-surface)'}
                      stroke="var(--accent-text)"
                      strokeWidth="1.75"
                    />
                    <text
                      x={x}
                      y={height - 9}
                      textAnchor="middle"
                      fill="var(--text-secondary)"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="rail-compare-amount"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Transfer Size (USD):
              </label>
              <input
                id="rail-compare-amount"
                type="number"
                min="1"
                step="500"
                value={compareAmountStr}
                onChange={(e) => {
                  const val = e.target.value;
                  setCompareAmountStr(val);
                  const n = Number(val);
                  if (!Number.isFinite(n) || n <= 0) {
                    setCompareError('Enter a transfer amount greater than $0.');
                  } else {
                    setCompareError(null);
                  }
                }}
                className="font-num h-9 w-36 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]"
              />
              {compareError && (
                <span className="text-xs font-medium text-[var(--semantic-danger)]">
                  {compareError}
                </span>
              )}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Estimated savings via Polygon USDC:{' '}
              <span className="font-num font-semibold text-[var(--semantic-positive)]">
                {formatUsd(railComparison.savingsUsd)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Polygon USDC rail */}
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Polygon USDC Rail
                </span>
                <span className="text-[11px] font-medium text-[var(--semantic-positive)]">
                  Lowest Slippage
                </span>
              </div>
              <div className="font-num mt-2 text-lg font-semibold text-[var(--text-primary)]">
                {formatUsd(railComparison.polygon.totalCostUsd)}{' '}
                <span className="text-xs font-normal text-[var(--text-secondary)]">total cost</span>
              </div>
              <dl className="mt-2.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">Network Gas</dt>
                  <dd className="font-num text-[var(--text-primary)]">
                    {formatUsd(railComparison.polygon.gasFeeUsd)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">
                    Off-Ramp Spread ({railComparison.polygon.spreadPct}%)
                  </dt>
                  <dd className="font-num text-[var(--text-primary)]">
                    {formatUsd(railComparison.polygon.slippageUsd)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">Net Settled ({corridor.quote})</dt>
                  <dd className="font-num font-medium text-[var(--text-primary)]">
                    {formatQuote(railComparison.polygon.netQuote, corridor.quote)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">Settlement Window</dt>
                  <dd className="text-[var(--text-primary)]">
                    {railComparison.polygon.settlementWindow}
                  </dd>
                </div>
              </dl>
            </div>

            {/* SWIFT ISO 20022 rail */}
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  ISO 20022 pacs.008 (SWIFT)
                </span>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Correspondent Wire
                </span>
              </div>
              <div className="font-num mt-2 text-lg font-semibold text-[var(--text-primary)]">
                {formatUsd(railComparison.swift.totalCostUsd)}{' '}
                <span className="text-xs font-normal text-[var(--text-secondary)]">total cost</span>
              </div>
              <dl className="mt-2.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">Fixed Wire Fee</dt>
                  <dd className="font-num text-[var(--text-primary)]">
                    {formatUsd(railComparison.swift.fixedFeeUsd)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">
                    FX Spread ({railComparison.swift.spreadPct}%)
                  </dt>
                  <dd className="font-num text-[var(--text-primary)]">
                    {formatUsd(railComparison.swift.slippageUsd)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">Net Settled ({corridor.quote})</dt>
                  <dd className="font-num font-medium text-[var(--text-primary)]">
                    {formatQuote(railComparison.swift.netQuote, corridor.quote)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-secondary)]">Settlement Window</dt>
                  <dd className="text-[var(--text-primary)]">
                    {railComparison.swift.settlementWindow}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* Grounded Treasury Advisory Bar (no thick border-l-4) */}
      <div className="flex flex-col items-start gap-2.5 rounded-b-lg border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
          <span
            className="shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold"
            style={{ color: recTone.color, backgroundColor: recTone.bg }}
          >
            {volatility.recommendation}
          </span>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {volatility.rationale}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenStageRule}
          className="btn-press min-h-[34px] rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
        >
          Arm Trigger Rule
        </button>
      </div>
    </section>
  );
}
