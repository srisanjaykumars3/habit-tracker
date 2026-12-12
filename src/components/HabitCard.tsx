import { Archive, Check, Pencil } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import { Habit, WeekStartDay } from '../types/habit';
import { CATEGORY_STYLES } from '../utils/categoryStyles';
import { formatFrequency, getHabitStats } from '../utils/streak';
import { ContributionHeatmap } from './ContributionHeatmap';

interface HabitCardProps {
  habit: Habit;
  todayKey: string;
  weekStart: WeekStartDay;
  onToggleDate: (habitId: string, dateKey: string) => void;
  onEdit: (habit: Habit) => void;
  onToggleArchive: (habitId: string) => void;
}

export function HabitCard({
  habit,
  todayKey,
  weekStart,
  onToggleDate,
  onEdit,
  onToggleArchive,
}: HabitCardProps) {
  const stats = useMemo(() => getHabitStats(habit, todayKey), [habit, todayKey]);
  const catStyle = CATEGORY_STYLES[habit.category];

  return (
    <motion.article
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top Row: Title + Unboxed Metadata + Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={`font-medium ${catStyle.textColor}`}>{habit.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFrequency(habit)}</span>
          </div>
          <h3 className="mt-1 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
            {habit.name}
          </h3>
          {habit.description && (
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
              {habit.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleDate(habit.id, todayKey)}
            aria-pressed={stats.completedToday}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600 ${
              stats.completedToday
                ? `${catStyle.checkBg} ${catStyle.checkBorder} text-white`
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Check className={`h-3.5 w-3.5 ${stats.completedToday ? 'stroke-[2.75]' : 'opacity-60'}`} />
            <span>{stats.completedToday ? 'Completed today' : 'Check in'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(habit)}
            aria-label={`Edit ${habit.name}`}
            title="Edit habit"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onToggleArchive(habit.id)}
            aria-label={`Archive ${habit.name}`}
            title="Archive habit"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Archive className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="mt-4 grid grid-cols-2 gap-4 border-y border-slate-100 py-3 sm:grid-cols-4 dark:border-slate-800">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Current streak
          </div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {stats.currentStreak}
            <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">days</span>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Longest streak
          </div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {stats.longestStreak}
            <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">days</span>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            30-day rate
          </div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {stats.completionRate30d}%
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Total check-ins
          </div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {stats.totalCompletions}
          </div>
        </div>
      </div>

      {/* 365-Day Contribution Heatmap */}
      <div className="mt-4">
        <ContributionHeatmap
          mode="habit"
          habit={habit}
          todayKey={todayKey}
          weekStart={weekStart}
          onToggleDate={onToggleDate}
        />
      </div>
    </motion.article>
  );
}
