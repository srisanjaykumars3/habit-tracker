import { useMemo } from 'react';
import { CATEGORIES, Habit, WeekStartDay } from '../types/habit';
import { CATEGORY_STYLES } from '../utils/categoryStyles';
import {
  formatFrequency,
  getAggregateDailyActivity,
  getHabitStats,
  getWeekdayConsistency,
} from '../utils/streak';
import { ContributionHeatmap } from './ContributionHeatmap';

interface AnalyticsViewProps {
  habits: Habit[];
  todayKey: string;
  weekStart: WeekStartDay;
}

export function AnalyticsView({ habits, todayKey, weekStart }: AnalyticsViewProps) {
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const habitSummaries = useMemo(
    () =>
      activeHabits.map((habit) => ({
        habit,
        stats: getHabitStats(habit, todayKey),
      })),
    [activeHabits, todayKey]
  );

  const overview = useMemo(() => {
    if (habitSummaries.length === 0) {
      return {
        avg30d: 0,
        bestActiveStreak: 0,
        allTimeBestStreak: 0,
        totalCheckIns: 0,
      };
    }

    const avg30d = Math.round(
      habitSummaries.reduce((acc, item) => acc + item.stats.completionRate30d, 0) /
        habitSummaries.length
    );
    const bestActiveStreak = Math.max(
      ...habitSummaries.map((item) => item.stats.currentStreak)
    );
    const allTimeBestStreak = Math.max(
      ...habitSummaries.map((item) => item.stats.longestStreak)
    );
    const totalCheckIns = habitSummaries.reduce(
      (acc, item) => acc + item.stats.totalCompletions,
      0
    );

    return { avg30d, bestActiveStreak, allTimeBestStreak, totalCheckIns };
  }, [habitSummaries]);

  const dailyActivity = useMemo(
    () => getAggregateDailyActivity(activeHabits, todayKey, 365),
    [activeHabits, todayKey]
  );

  const weekdayRows = useMemo(
    () => getWeekdayConsistency(activeHabits, todayKey, weekStart, 90),
    [activeHabits, todayKey, weekStart]
  );

  const categoryBreakdown = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const items = habitSummaries.filter((s) => s.habit.category === cat);
      const count = items.length;
      const avgRate =
        count > 0
          ? Math.round(items.reduce((acc, s) => acc + s.stats.completionRate30d, 0) / count)
          : 0;
      const total = items.reduce((acc, s) => acc + s.stats.totalCompletions, 0);
      return { category: cat, count, avgRate, total };
    });
  }, [habitSummaries]);

  if (activeHabits.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          No active habits to analyze
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Add or restore at least one habit to view your 365-day activity, weekday consistency, and category breakdown.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            30-Day Consistency
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.avg30d}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            Across {activeHabits.length} active {activeHabits.length === 1 ? 'habit' : 'habits'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Top Active Streak
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.bestActiveStreak}d
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            Current unbroken run
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            All-Time Record
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.allTimeBestStreak}d
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            Longest recorded streak
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Check-Ins
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {overview.totalCheckIns}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            Logged completions
          </div>
        </div>
      </div>

      {/* Combined 365-Day Contribution Heatmap */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Annual Consistency Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily completion intensity across all active scheduled habits over the past 365 days.
            </p>
          </div>
        </div>

        <ContributionHeatmap
          mode="aggregate"
          dailyActivity={dailyActivity}
          todayKey={todayKey}
          weekStart={weekStart}
        />
      </section>

      {/* Weekday Consistency + Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Weekday Consistency */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Consistency by Weekday
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Completion rate over the last 90 days
          </p>

          <div className="mt-5 space-y-3">
            {weekdayRows.map((row) => (
              <div key={row.weekday} className="flex items-center gap-3">
                <span className="w-9 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {row.label}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-200 dark:bg-emerald-500"
                    style={{ width: `${row.rate}%` }}
                  />
                </div>
                <span className="w-12 text-right font-mono text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                  {row.rate}%
                </span>
                <span className="hidden w-16 text-right font-mono text-[11px] text-slate-400 tabular-nums sm:inline dark:text-slate-500">
                  {row.completed}/{row.scheduled}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Category Performance */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            30-day average completion rate by group
          </p>

          <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
            {categoryBreakdown.map((item) => {
              const catStyle = CATEGORY_STYLES[item.category];
              return (
                <div key={item.category} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${catStyle.textColor}`}>
                        {item.category}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-500 tabular-nums dark:text-slate-400">
                        {item.count} {item.count === 1 ? 'habit' : 'habits'}
                      </span>
                    </div>
                    <div className="font-mono font-medium text-slate-800 tabular-nums dark:text-slate-200">
                      {item.count > 0 ? `${item.avgRate}%` : '—'}
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${catStyle.barFill}`}
                      style={{ width: `${item.avgRate}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* High-Density Comparison Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Habit Comparison
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="px-4 py-2.5 sm:px-6">Habit</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Schedule</th>
                <th className="px-3 py-2.5 text-right">Current</th>
                <th className="px-3 py-2.5 text-right">Longest</th>
                <th className="px-3 py-2.5 text-right">30d Rate</th>
                <th className="px-3 py-2.5 text-right">90d Rate</th>
                <th className="px-4 py-2.5 text-right sm:px-6">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {habitSummaries.map(({ habit, stats }) => {
                const catStyle = CATEGORY_STYLES[habit.category];
                return (
                  <tr
                    key={habit.id}
                    className="h-10 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="max-w-[200px] truncate px-4 py-2 font-medium text-slate-900 sm:px-6 dark:text-slate-100">
                      {habit.name}
                    </td>
                    <td className={`px-3 py-2 font-medium whitespace-nowrap ${catStyle.textColor}`}>
                      {habit.category}
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {formatFrequency(habit)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      {stats.currentStreak}d
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300">
                      {stats.longestStreak}d
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      {stats.completionRate30d}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300">
                      {stats.completionRate90d}%
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-slate-700 tabular-nums sm:px-6 dark:text-slate-300">
                      {stats.totalCompletions}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
