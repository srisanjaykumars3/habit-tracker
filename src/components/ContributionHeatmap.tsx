import { useEffect, useMemo, useRef, useState } from 'react';
import { Habit, WeekStartDay } from '../types/habit';
import { CATEGORY_STYLES } from '../utils/categoryStyles';
import { buildHeatmapGrid, formatReadableDate, HeatmapCellData } from '../utils/date';
import { DailyAggregateEntry, isScheduledDay } from '../utils/streak';

interface SingleHabitHeatmapProps {
  mode: 'habit';
  habit: Habit;
  todayKey: string;
  weekStart: WeekStartDay;
  onToggleDate: (habitId: string, dateKey: string) => void;
}

interface AggregateHeatmapProps {
  mode: 'aggregate';
  dailyActivity: Record<string, DailyAggregateEntry>;
  todayKey: string;
  weekStart: WeekStartDay;
}

type ContributionHeatmapProps = SingleHabitHeatmapProps | AggregateHeatmapProps;

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ContributionHeatmap(props: ContributionHeatmapProps) {
  const { todayKey, weekStart } = props;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [hoveredCell, setHoveredCell] = useState<HeatmapCellData | null>(null);

  const grid = useMemo(() => buildHeatmapGrid(todayKey, weekStart), [todayKey, weekStart]);

  const completionSet = useMemo(() => {
    if (props.mode !== 'habit') return null;
    return new Set(props.habit.completions);
  }, [props]);

  // Keep the most recent weeks (today) visible on initial render when horizontally scrollable
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [grid.weeks.length]);

  const orderedWeekdayLabels = useMemo(() => {
    return Array.from({ length: 7 }, (_, rowIdx) => {
      const wd = (weekStart + rowIdx) % 7;
      // Display alternating labels (rows 1, 3, 5) to keep the axis uncluttered
      return rowIdx === 1 || rowIdx === 3 || rowIdx === 5 ? WEEKDAY_LABELS[wd] : '';
    });
  }, [weekStart]);

  const getInspectionText = (): string => {
    if (!hoveredCell || !hoveredCell.inRange) {
      return props.mode === 'habit'
        ? 'Last 365 days · Click any day to toggle'
        : 'Last 365 days · Combined habit consistency';
    }

    const readable = formatReadableDate(hoveredCell.dateKey);
    if (props.mode === 'habit') {
      const done = completionSet?.has(hoveredCell.dateKey) ?? false;
      const scheduled = isScheduledDay(props.habit, hoveredCell.dateKey);
      if (done) return `${readable} · Completed`;
      if (!scheduled) return `${readable} · Off day`;
      if (hoveredCell.dateKey === todayKey) return `${readable} · Due today`;
      return `${readable} · Missed`;
    } else {
      const entry = props.dailyActivity[hoveredCell.dateKey];
      if (!entry || entry.scheduledCount === 0) {
        return `${readable} · No scheduled habits`;
      }
      return `${readable} · ${entry.completedCount} of ${entry.scheduledCount} completed (${Math.round(
        entry.ratio * 100
      )}%)`;
    }
  };

  const getCellStyle = (cell: HeatmapCellData): string => {
    if (!cell.inRange) {
      return 'bg-transparent pointer-events-none';
    }

    const isToday = cell.dateKey === todayKey;
    const todayRing = isToday ? 'ring-1 ring-slate-900/50 dark:ring-slate-100/60 ring-offset-1 ring-offset-white dark:ring-offset-slate-900' : '';

    if (props.mode === 'habit') {
      const completed = completionSet?.has(cell.dateKey) ?? false;
      const scheduled = isScheduledDay(props.habit, cell.dateKey);
      const styles = CATEGORY_STYLES[props.habit.category];

      if (completed) {
        return `${styles.heatmapFilled} ${todayRing} hover:brightness-110`;
      }
      if (!scheduled) {
        return `bg-slate-100/70 dark:bg-slate-800/40 ${todayRing} hover:bg-slate-200 dark:hover:bg-slate-700/70`;
      }
      return `bg-slate-200/80 dark:bg-slate-800 ${todayRing} hover:bg-slate-300 dark:hover:bg-slate-700`;
    }

    // Aggregate mode
    const entry = props.dailyActivity[cell.dateKey];
    if (!entry || entry.scheduledCount === 0 || entry.completedCount === 0) {
      return `bg-slate-200/75 dark:bg-slate-800 ${todayRing}`;
    }
    if (entry.ratio >= 0.85) {
      return `bg-emerald-600 dark:bg-emerald-500 ${todayRing}`;
    }
    if (entry.ratio >= 0.55) {
      return `bg-emerald-500/80 dark:bg-emerald-600 ${todayRing}`;
    }
    if (entry.ratio >= 0.3) {
      return `bg-emerald-400/75 dark:bg-emerald-700 ${todayRing}`;
    }
    return `bg-emerald-200 dark:bg-emerald-900/80 ${todayRing}`;
  };

  return (
    <div className="w-full">
      {/* Quiet inspection line + legend */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="truncate font-mono text-[11px] tabular-nums">{getInspectionText()}</span>

        {props.mode === 'habit' ? (
          <div className="flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-slate-200/80 dark:bg-slate-800" />
              Missed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-[2px] ${CATEGORY_STYLES[props.habit.category].heatmapFilled}`}
              />
              Done
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px]">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-[2px] bg-slate-200/75 dark:bg-slate-800" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-200 dark:bg-emerald-900/80" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400/75 dark:bg-emerald-700" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/80 dark:bg-emerald-600" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600 dark:bg-emerald-500" />
            <span>More</span>
          </div>
        )}
      </div>

      {/* Scrollable 53-week grid */}
      <div
        ref={scrollRef}
        className="heatmap-scroll overflow-x-auto pb-1"
        onMouseLeave={() => setHoveredCell(null)}
      >
        <div className="inline-flex min-w-max flex-col pr-3">
          {/* Month headers */}
          <div className="mb-1 flex pl-7">
            <div className="relative h-4" style={{ width: `${grid.weeks.length * 14}px` }}>
              {grid.monthLabels.map((m) => (
                <span
                  key={`${m.label}-${m.weekIndex}`}
                  className="absolute top-0 text-[10px] font-medium text-slate-400 dark:text-slate-500 select-none"
                  style={{ left: `${m.weekIndex * 14}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>

          {/* Weekday axis + Week columns */}
          <div className="flex items-start">
            <div className="mr-1.5 flex w-6 flex-col gap-[3px] shrink-0 select-none">
              {orderedWeekdayLabels.map((label, idx) => (
                <div
                  key={idx}
                  className="flex h-[11px] items-center justify-end text-[10px] leading-none text-slate-400 dark:text-slate-500"
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="flex gap-[3px]">
              {grid.weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((cell) => {
                    if (!cell.inRange) {
                      return (
                        <div
                          key={cell.dateKey}
                          aria-hidden="true"
                          className="h-[11px] w-[11px] rounded-[2px] bg-transparent pointer-events-none"
                        />
                      );
                    }

                    if (props.mode === 'habit') {
                      const done = completionSet?.has(cell.dateKey) ?? false;
                      return (
                        <button
                          key={cell.dateKey}
                          type="button"
                          aria-label={`${props.habit.name} on ${formatReadableDate(cell.dateKey)}: ${
                            done ? 'Completed' : 'Not completed'
                          }`}
                          aria-pressed={done}
                          onMouseEnter={() => setHoveredCell(cell)}
                          onFocus={() => setHoveredCell(cell)}
                          onClick={() => props.onToggleDate(props.habit.id, cell.dateKey)}
                          className={`h-[11px] w-[11px] rounded-[2px] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 active:scale-90 ${getCellStyle(
                            cell
                          )}`}
                        />
                      );
                    }

                    const entry = props.dailyActivity[cell.dateKey];
                    const labelText =
                      entry && entry.scheduledCount > 0
                        ? `${formatReadableDate(cell.dateKey)}: ${entry.completedCount} of ${entry.scheduledCount} completed`
                        : `${formatReadableDate(cell.dateKey)}: No scheduled habits`;

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        aria-label={labelText}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onFocus={() => setHoveredCell(cell)}
                        onClick={() => setHoveredCell(cell)}
                        className={`h-[11px] w-[11px] rounded-[2px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 ${getCellStyle(
                          cell
                        )}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
