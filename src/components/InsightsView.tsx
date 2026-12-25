import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import type { FocusSession, Task } from '../types';
import {
  computeCategoryBreakdown,
  computeStreakDays,
  computeWeeklyMomentum,
  formatMinutesHuman,
} from '../utils/workspaceLogic';
import { generateWeeklyDigest, type WeeklyDigestResponse } from '../services/aiClient';
import { CategoryBreakdownChart, WeeklyMomentumChart } from './Charts';

interface InsightsViewProps {
  tasks: Task[];
  focusSessions: FocusSession[];
  dailyFocusGoalMinutes: number;
  todayKey: string;
}

export function InsightsView({
  tasks,
  focusSessions,
  dailyFocusGoalMinutes,
  todayKey,
}: InsightsViewProps) {
  const [digest, setDigest] = useState<WeeklyDigestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const weekly = computeWeeklyMomentum(tasks, focusSessions, todayKey);
  const breakdown = computeCategoryBreakdown(tasks, focusSessions);
  const streak = computeStreakDays(tasks, focusSessions, todayKey);

  const totalWeeklyMinutes = weekly.reduce((sum, d) => sum + d.focusMinutes, 0);
  const totalWeeklyDone = weekly.reduce((sum, d) => sum + d.completedTasks, 0);
  const totalDone = tasks.filter((t) => t.status === 'done').length;
  const completionRate =
    tasks.length === 0 ? 0 : Math.round((totalDone / tasks.length) * 100);
  const avgDailyMinutes = Math.round(totalWeeklyMinutes / 7);

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const recentSessions = [...focusSessions]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 6);

  const handleGenerateDigest = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await generateWeeklyDigest({
        totalTasks: tasks.length,
        totalCompleted: totalDone,
        completionRatePercent: completionRate,
        focusMinutesLast7Days: totalWeeklyMinutes,
        completedLast7Days: totalWeeklyDone,
        dailyGoalMinutes: dailyFocusGoalMinutes,
        streakDays: streak,
        categories: breakdown.map((b) => ({
          area: b.label,
          tasks: b.taskCount,
          done: b.doneCount,
          focusMinutes: b.focusMinutes,
        })),
      });
      setDigest(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not write your weekly digest right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hairline Summary Ledger */}
      <section
        aria-label="Weekly summary statistics"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#D9DCE6] divide-y lg:divide-y-0 lg:divide-x divide-[#D9DCE6]"
      >
        {[
          { label: 'Focus (7 days)', value: formatMinutesHuman(totalWeeklyMinutes), sub: `Average ${avgDailyMinutes} min/day` },
          { label: 'Tasks completed', value: `${totalDone}/${tasks.length}`, sub: `${completionRate}% completion rate` },
          { label: 'Current streak', value: `${streak}d`, sub: 'Days with logged work' },
          { label: 'Focus sessions', value: String(focusSessions.length), sub: 'Completed sprints' },
        ].map((card, idx) => (
          <div
            key={card.label}
            className={`py-4 ${
              idx % 2 === 0 ? 'pr-4 lg:px-5' : 'pl-4 lg:px-5'
            } ${idx === 0 ? 'lg:pl-1' : ''} ${idx === 3 ? 'lg:pr-1' : ''}`}
          >
            <p className="text-xs font-medium text-[#4E5468]">{card.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#151828] tabular-nums">
              {card.value}
            </p>
            <p className="mt-0.5 text-xs text-[#6E7488] tabular-nums">{card.sub}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6">
          <WeeklyMomentumChart data={weekly} goalMinutes={dailyFocusGoalMinutes} />
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6">
          <CategoryBreakdownChart items={breakdown} />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="tactile-frame lg:col-span-7 rounded-2xl bg-[#2243E8] text-white p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-xl font-bold tracking-tight text-white">
                  Weekly digest
                </h3>
                <p className="text-xs text-white/80 mt-0.5">
                  Turn real focus time and completions into next-week priorities
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateDigest}
                disabled={loading}
                className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-[#FFBE0B] px-4 py-2 text-xs font-bold text-[#151828] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Writing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{digest ? 'Refresh digest' : 'Write weekly digest'}</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#FFBE0B] mb-3">
                {error}
              </p>
            )}

            {digest ? (
              <div className="space-y-4 pt-3 border-t border-white/20">
                <div>
                  <h4 className="font-display text-xl font-bold text-white">
                    {digest.headline}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-white/90">
                    {digest.summary}
                  </p>
                </div>
                {digest.suggestions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold text-[#FFBE0B]">
                      Suggested focus for next week
                    </p>
                    <ul className="space-y-2 text-sm text-white">
                      {digest.suggestions.map((tip, idx) => (
                        <li key={idx} className="flex items-baseline gap-2.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#FFBE0B] shrink-0 translate-y-[-2px]" aria-hidden="true" />
                          <span className="leading-relaxed">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-white/10 border border-white/15 px-5 py-8 text-center">
                <p className="text-sm font-semibold text-white">
                  Ready whenever you want a check-in
                </p>
                <p className="mt-1 text-xs text-white/80">
                  Press &ldquo;Write weekly digest&rdquo; for a concise recap of your real workspace progress.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#D9DCE6] bg-white p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold tracking-tight text-[#151828] mb-1">
            Recent sprints
          </h3>
          <p className="text-xs text-[#4E5468] mb-4">Latest completed focus sessions</p>

          {recentSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#4E5468]">
              Run a focus sprint on Today to start logging sessions.
            </p>
          ) : (
            <ul className="divide-y divide-[#D9DCE6]">
              {recentSessions.map((session) => {
                const linked = session.taskId ? taskMap.get(session.taskId) : undefined;
                return (
                  <li
                    key={session.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#151828]">
                        {linked ? linked.title : 'Open focus sprint'}
                      </p>
                      <p className="text-xs text-[#6E7488] tabular-nums">{session.dateKey}</p>
                    </div>
                    <span className="text-xs font-bold text-[#151828] tabular-nums shrink-0">
                      {formatMinutesHuman(session.minutes)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
