import { Calendar, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import { Habit } from '../types/habit';
import { CATEGORY_STYLES } from '../utils/categoryStyles';
import { addDays, formatReadableDate, formatWeekdayShort, isValidDateKey, parseLocalDateKey } from '../utils/date';
import { calculateCurrentStreak, formatFrequency, isScheduledDay } from '../utils/streak';

interface DailyCheckInProps {
  habits: Habit[];
  todayKey: string;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onToggleDate: (habitId: string, dateKey: string) => void;
  onCreateHabit: () => void;
}

export function DailyCheckIn({
  habits,
  todayKey,
  selectedDate,
  onSelectDate,
  onToggleDate,
  onCreateHabit,
}: DailyCheckInProps) {
  // Show a 7-day rolling window ending at max(selectedDate or todayKey) — anchored around selectedDate when browsing history
  const windowDays = useMemo(() => {
    const anchorEnd =
      selectedDate >= addDays(todayKey, -6) ? todayKey : addDays(selectedDate, 3) > todayKey ? todayKey : addDays(selectedDate, 3);
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      days.push(addDays(anchorEnd, -i));
    }
    return days;
  }, [selectedDate, todayKey]);

  const { scheduledDone, scheduledTotal, totalDoneOnDate } = useMemo(() => {
    let sDone = 0;
    let sTotal = 0;
    let allDone = 0;
    for (const h of habits) {
      const done = h.completions.includes(selectedDate);
      const scheduled = isScheduledDay(h, selectedDate);
      if (done) allDone += 1;
      if (scheduled) {
        sTotal += 1;
        if (done) sDone += 1;
      }
    }
    return { scheduledDone: sDone, scheduledTotal: sTotal, totalDoneOnDate: allDone };
  }, [habits, selectedDate]);

  const progressPct = scheduledTotal > 0 ? Math.round((scheduledDone / scheduledTotal) * 100) : 0;
  const isToday = selectedDate === todayKey;

  const handleShiftDay = (delta: number) => {
    const next = addDays(selectedDate, delta);
    if (next <= todayKey) {
      onSelectDate(next);
    }
  };

  return (
    <section
      aria-label="Daily check-in"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header row: Date context + quick controls */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg dark:text-slate-100">
              {isToday ? 'Today’s Check-In' : 'Past Check-In'}
            </h2>
            <span className="text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {formatReadableDate(selectedDate)}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {habits.length === 0
              ? 'No habits match the current filter'
              : scheduledTotal > 0
                ? `${scheduledDone} of ${scheduledTotal} scheduled completed (${progressPct}%)${
                    totalDoneOnDate > scheduledDone ? ` · ${totalDoneOnDate - scheduledDone} bonus` : ''
                  }`
                : `${totalDoneOnDate} completed on rest day`}
          </p>
        </div>

        {/* Date navigation controls */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleShiftDay(-1)}
            aria-label="Previous day"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <label className="relative inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
            <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="whitespace-nowrap">Jump to date</span>
            <input
              type="date"
              value={selectedDate}
              max={todayKey}
              aria-label="Select check-in date"
              onChange={(e) => {
                if (isValidDateKey(e.target.value) && e.target.value <= todayKey) {
                  onSelectDate(e.target.value);
                }
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>

          <button
            type="button"
            onClick={() => handleShiftDay(1)}
            disabled={selectedDate >= todayKey}
            aria-label="Next day"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {!isToday && (
            <button
              type="button"
              onClick={() => onSelectDate(todayKey)}
              className="ml-1 min-h-[40px] rounded-lg bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Horizontal 7-day thumb-friendly date strip */}
      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {windowDays.map((dayKey) => {
          const isSelected = dayKey === selectedDate;
          const dayNum = parseLocalDateKey(dayKey).getDate();
          const dayLabel = formatWeekdayShort(dayKey).slice(0, 3);
          const isCurrentToday = dayKey === todayKey;
          const anyCompleted = habits.some((h) => h.completions.includes(dayKey));

          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => onSelectDate(dayKey)}
              aria-pressed={isSelected}
              className={`flex min-h-[52px] flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                isSelected
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/80'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? 'text-slate-300 dark:text-slate-600' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {dayLabel}
              </span>
              <span className="mt-0.5 text-sm font-semibold tabular-nums">
                {dayNum}
              </span>
              <span
                className={`mt-1 h-1 w-4 rounded-full ${
                  anyCompleted
                    ? isSelected
                      ? 'bg-emerald-400 dark:bg-emerald-600'
                      : 'bg-emerald-500'
                    : isCurrentToday
                      ? isSelected
                        ? 'bg-slate-500'
                        : 'bg-slate-300 dark:bg-slate-700'
                      : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Progress bar */}
      {habits.length > 0 && scheduledTotal > 0 && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-200 ease-out dark:bg-emerald-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Interactive habit check-in list */}
      {habits.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center dark:border-slate-800">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No active habits to check in
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Create a habit or switch category filters to start tracking.
          </p>
          <button
            type="button"
            onClick={onCreateHabit}
            className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            New Habit
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {habits.map((habit) => {
            const completed = habit.completions.includes(selectedDate);
            const scheduled = isScheduledDay(habit, selectedDate);
            const streak = calculateCurrentStreak(habit, todayKey);
            const catStyle = CATEGORY_STYLES[habit.category];

            return (
              <motion.button
                key={habit.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.12 }}
                onClick={() => onToggleDate(habit.id, selectedDate)}
                aria-pressed={completed}
                className={`group flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                  completed
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/35'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* Animated check box */}
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 ${
                      completed
                        ? `${catStyle.checkBg} ${catStyle.checkBorder} text-white`
                        : 'border-slate-300 bg-white group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-950 dark:group-hover:border-slate-500'
                    }`}
                  >
                    <motion.span
                      initial={false}
                      animate={{ scale: completed ? 1 : 0, opacity: completed ? 1 : 0 }}
                      transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                      className="flex items-center justify-center"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                    </motion.span>
                  </span>

                  <div className="min-w-0">
                    <div
                      className={`truncate text-sm font-medium transition-colors ${
                        completed
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {habit.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className={catStyle.textColor}>{habit.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{formatFrequency(habit)}</span>
                      {!scheduled && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-400 dark:text-slate-500">Off day</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                    {streak}d
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500">streak</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </section>
  );
}
