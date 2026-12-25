import { useState } from 'react';
import type { CategoryBreakdownItem, DailyMomentumPoint } from '../utils/workspaceLogic';
import { formatMinutesHuman } from '../utils/workspaceLogic';

export function WeeklyMomentumChart({
  data,
  goalMinutes,
  compact = false,
}: {
  data: DailyMomentumPoint[];
  goalMinutes: number;
  compact?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(60, goalMinutes, ...data.map((d) => d.focusMinutes));
  const ceiling = Math.ceil(maxVal / 30) * 30;
  const chartHeight = compact ? 168 : 220;
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1];
  const goalTopPct = Math.max(6, Math.min(92, (1 - goalMinutes / ceiling) * 100));

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 mb-5">
        <div>
          <h3 className="font-display text-lg font-bold tracking-tight text-[#151828]">
            Weekly momentum
          </h3>
          <p className="text-xs text-[#4E5468] mt-0.5 tabular-nums">
            {activePoint
              ? `${activePoint.isToday ? 'Today' : activePoint.label}: ${formatMinutesHuman(
                  activePoint.focusMinutes
                )} focused across ${activePoint.completedTasks} completed ${
                  activePoint.completedTasks === 1 ? 'task' : 'tasks'
                }`
              : 'Focus minutes logged over the last 7 days'}
          </p>
        </div>
        <span className="text-xs font-semibold text-[#4E5468] tabular-nums whitespace-nowrap shrink-0">
          Target {formatMinutesHuman(goalMinutes)}
        </span>
      </div>

      <div className="relative" style={{ height: `${chartHeight}px` }}>
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#151828]/25"
          style={{ top: `${goalTopPct}%` }}
          aria-hidden="true"
        />

        <div className="flex h-full items-end gap-2.5 sm:gap-4 pt-2">
          {data.map((point, idx) => {
            const pct = Math.max(4, Math.round((point.focusMinutes / ceiling) * 100));
            const isHovered = hoveredIdx === idx;
            const barColor = point.isToday
              ? '#FFBE0B'
              : point.focusMinutes >= goalMinutes
              ? '#00A878'
              : '#2243E8';

            return (
              <button
                key={point.dateKey}
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                aria-label={`${point.label}: ${point.focusMinutes} focus minutes, ${point.completedTasks} completed tasks`}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-2 focus:outline-none cursor-pointer"
              >
                <div className="relative flex w-full flex-1 items-end">
                  <div
                    className="relative w-full"
                    style={{ height: `${point.focusMinutes === 0 ? 3 : pct}%` }}
                  >
                    <span
                      className={`absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-semibold tabular-nums whitespace-nowrap transition-opacity duration-150 ${
                        isHovered || point.isToday
                          ? 'text-[#151828] opacity-100'
                          : 'text-[#6E7488] opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {point.focusMinutes}m
                    </span>
                    <div
                      className={`h-full w-full rounded-t-md border-x border-t transition-transform duration-150 origin-bottom group-hover:scale-x-105 ${
                        point.focusMinutes === 0 ? 'border-[#D9DCE6]' : 'border-[#151828]'
                      }`}
                      style={{
                        backgroundColor: point.focusMinutes === 0 ? '#EEF1F8' : barColor,
                        opacity: hoveredIdx === null || isHovered ? 1 : 0.65,
                      }}
                    />
                  </div>
                </div>
                <span
                  className={`text-xs whitespace-nowrap ${
                    point.isToday
                      ? 'font-bold text-[#151828]'
                      : 'font-medium text-[#4E5468]'
                  }`}
                >
                  {point.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CategoryBreakdownChart({ items }: { items: CategoryBreakdownItem[] }) {
  const maxTasks = Math.max(1, ...items.map((item) => item.taskCount));

  return (
    <div>
      <div className="mb-5">
        <h3 className="font-display text-lg font-bold tracking-tight text-[#151828]">
          Tasks by area
        </h3>
        <p className="text-xs text-[#4E5468] mt-0.5">
          Completed counts and logged sprint time
        </p>
      </div>

      <div className="space-y-4">
        {items.map((item) => {
          const widthPct =
            item.taskCount === 0 ? 0 : Math.max(6, Math.round((item.taskCount / maxTasks) * 100));
          return (
            <div key={item.category} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-[#151828]">{item.label}</span>
                <span className="text-xs text-[#4E5468] tabular-nums">
                  {item.doneCount} of {item.taskCount} done, {formatMinutesHuman(item.focusMinutes)}
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#EEF1F8] border border-[#151828]/15">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
