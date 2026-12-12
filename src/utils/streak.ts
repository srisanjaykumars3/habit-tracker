import { Habit, HabitStats, WEEKDAYS_SHORT, WeekStartDay } from '../types/habit';
import { addDays, diffDays, getWeekday } from './date';

/**
 * Returns true if the habit is scheduled for the given local dateKey.
 */
export function isScheduledDay(habit: Pick<Habit, 'frequency' | 'targetDays'>, dateKey: string): boolean {
  if (habit.frequency === 'daily') return true;
  if (!habit.targetDays || habit.targetDays.length === 0) return false;
  return habit.targetDays.includes(getWeekday(dateKey));
}

/**
 * Formats habit frequency as concise human-readable text.
 */
export function formatFrequency(habit: Pick<Habit, 'frequency' | 'targetDays'>): string {
  if (habit.frequency === 'daily') return 'Daily';
  const sorted = [...habit.targetDays].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Daily';
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.length === 2 && sorted.join(',') === '0,6') return 'Weekends';
  if (sorted.length === 0) return 'No days';
  return sorted.map((d) => WEEKDAYS_SHORT[d]).join(', ');
}

/**
 * Calculates the active current streak ending on or before `todayKey`.
 *
 * Rules:
 * - Unscheduled days do not break a streak (and count only if completed).
 * - If `todayKey` is scheduled and NOT yet completed, the active streak from
 *   prior scheduled days is preserved until the day ends (so morning check-ins
 *   don't show 0 before the user checks in today).
 * - Never counts completions in the future (> todayKey).
 */
export function calculateCurrentStreak(habit: Habit, todayKey: string): number {
  const completionSet = new Set(habit.completions.filter((d) => d <= todayKey));
  if (completionSet.size === 0) return 0;

  // Determine the earliest possible boundary so backward walk stays bounded
  let earliest = habit.createdAt <= todayKey ? habit.createdAt : todayKey;
  for (const d of completionSet) {
    if (d < earliest) earliest = d;
  }

  let streak = 0;
  let cursor = todayKey;

  // If today is scheduled and not yet completed, step back to yesterday before checking breaks
  if (isScheduledDay(habit, todayKey) && !completionSet.has(todayKey)) {
    cursor = addDays(todayKey, -1);
  }

  while (cursor >= earliest) {
    const completed = completionSet.has(cursor);
    const scheduled = isScheduledDay(habit, cursor);

    if (completed) {
      streak += 1;
    } else if (scheduled) {
      // Missed a scheduled day -> streak ends
      break;
    }

    cursor = addDays(cursor, -1);
  }

  return streak;
}

/**
 * Calculates the longest unbroken streak across the habit's full recorded history up to `todayKey`.
 */
export function calculateLongestStreak(habit: Habit, todayKey: string): number {
  const completionSet = new Set(habit.completions.filter((d) => d <= todayKey));
  if (completionSet.size === 0) return 0;

  let earliest = habit.createdAt <= todayKey ? habit.createdAt : todayKey;
  for (const d of completionSet) {
    if (d < earliest) earliest = d;
  }

  let best = 0;
  let running = 0;
  const span = diffDays(earliest, todayKey);

  for (let i = 0; i <= span; i++) {
    const dayKey = addDays(earliest, i);
    const completed = completionSet.has(dayKey);
    const scheduled = isScheduledDay(habit, dayKey);

    if (completed) {
      running += 1;
      if (running > best) best = running;
    } else if (scheduled) {
      running = 0;
    }
  }

  return best;
}

/**
 * Calculates completion percentage over the last `windowDays` (or full lifetime if null),
 * bounded by the habit's earliest history (`min(createdAt, earliestCompletion)`).
 */
export function calculateCompletionRate(
  habit: Habit,
  todayKey: string,
  windowDays: number | null = 30
): number {
  const completionSet = new Set(habit.completions.filter((d) => d <= todayKey));

  let earliestHistory = habit.createdAt <= todayKey ? habit.createdAt : todayKey;
  for (const d of completionSet) {
    if (d < earliestHistory) earliestHistory = d;
  }

  const windowStart =
    windowDays !== null ? addDays(todayKey, -(windowDays - 1)) : earliestHistory;

  const effectiveStart = windowStart > earliestHistory ? windowStart : earliestHistory;
  const totalDays = diffDays(effectiveStart, todayKey) + 1;
  if (totalDays <= 0) return 0;

  let scheduledCount = 0;
  let completedScheduledCount = 0;

  for (let i = 0; i < totalDays; i++) {
    const dayKey = addDays(effectiveStart, i);
    if (isScheduledDay(habit, dayKey)) {
      scheduledCount += 1;
      if (completionSet.has(dayKey)) {
        completedScheduledCount += 1;
      }
    }
  }

  if (scheduledCount === 0) {
    for (const d of completionSet) {
      if (d >= effectiveStart && d <= todayKey) return 100;
    }
    return 0;
  }

  return Math.round((completedScheduledCount / scheduledCount) * 100);
}

export function getHabitStats(habit: Habit, todayKey: string): HabitStats {
  const completionSet = new Set(habit.completions.filter((d) => d <= todayKey));
  return {
    currentStreak: calculateCurrentStreak(habit, todayKey),
    longestStreak: calculateLongestStreak(habit, todayKey),
    completionRate30d: calculateCompletionRate(habit, todayKey, 30),
    completionRate90d: calculateCompletionRate(habit, todayKey, 90),
    completionRateAll: calculateCompletionRate(habit, todayKey, null),
    totalCompletions: completionSet.size,
    completedToday: completionSet.has(todayKey),
    scheduledToday: isScheduledDay(habit, todayKey),
  };
}

export interface DailyAggregateEntry {
  dateKey: string;
  completedCount: number;
  scheduledCount: number;
  ratio: number; // 0..1
}

function getHabitEarliestActiveDate(habit: Habit): string {
  let earliest = habit.createdAt;
  for (const c of habit.completions) {
    if (c < earliest) earliest = c;
  }
  return earliest;
}

/**
 * Computes aggregate daily completion intensity across active habits for the last `days` days.
 */
export function getAggregateDailyActivity(
  habits: Habit[],
  todayKey: string,
  days = 365
): Record<string, DailyAggregateEntry> {
  const activeHabits = habits.filter((h) => !h.archived);
  const completionSets = activeHabits.map((h) => new Set(h.completions));
  const earliestDates = activeHabits.map(getHabitEarliestActiveDate);
  const map: Record<string, DailyAggregateEntry> = {};

  for (let i = days - 1; i >= 0; i--) {
    const dateKey = addDays(todayKey, -i);
    let scheduledCount = 0;
    let completedCount = 0;

    for (let idx = 0; idx < activeHabits.length; idx++) {
      if (earliestDates[idx] > dateKey) {
        continue;
      }
      const habit = activeHabits[idx];
      const scheduled = isScheduledDay(habit, dateKey);
      const completed = completionSets[idx].has(dateKey);
      if (scheduled) scheduledCount += 1;
      if (completed && scheduled) completedCount += 1;
      else if (completed && !scheduled) {
        // Bonus completion on off-day still counts positively
        completedCount += 1;
        scheduledCount += 1;
      }
    }

    const ratio = scheduledCount > 0 ? Math.min(1, completedCount / scheduledCount) : 0;
    map[dateKey] = {
      dateKey,
      completedCount,
      scheduledCount,
      ratio,
    };
  }

  return map;
}

export interface WeekdayConsistencyRow {
  weekday: number;
  label: string;
  scheduled: number;
  completed: number;
  rate: number;
}

/**
 * Calculates completion consistency per day of week over the last `windowDays` days.
 */
export function getWeekdayConsistency(
  habits: Habit[],
  todayKey: string,
  weekStart: WeekStartDay = 0,
  windowDays = 90
): WeekdayConsistencyRow[] {
  const activeHabits = habits.filter((h) => !h.archived);
  const completionSets = activeHabits.map((h) => new Set(h.completions));
  const earliestDates = activeHabits.map(getHabitEarliestActiveDate);

  const totals = Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    scheduled: 0,
    completed: 0,
  }));

  for (let i = windowDays - 1; i >= 0; i--) {
    const dateKey = addDays(todayKey, -i);
    const weekday = getWeekday(dateKey);

    for (let idx = 0; idx < activeHabits.length; idx++) {
      if (earliestDates[idx] > dateKey) continue;
      const habit = activeHabits[idx];

      if (isScheduledDay(habit, dateKey)) {
        totals[weekday].scheduled += 1;
        if (completionSets[idx].has(dateKey)) {
          totals[weekday].completed += 1;
        }
      }
    }
  }

  const orderedIndices = Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7);
  return orderedIndices.map((wd) => {
    const row = totals[wd];
    return {
      weekday: wd,
      label: WEEKDAYS_SHORT[wd],
      scheduled: row.scheduled,
      completed: row.completed,
      rate: row.scheduled > 0 ? Math.round((row.completed / row.scheduled) * 100) : 0,
    };
  });
}
