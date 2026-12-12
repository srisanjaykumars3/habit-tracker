import { WeekStartDay } from '../types/habit';

/**
 * Formats a Date object into a local YYYY-MM-DD key without UTC conversion.
 * Avoids off-by-one bugs caused by toISOString() across timezones.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a local YYYY-MM-DD string into a Date set at local noon (12:00:00)
 * so daylight saving time transitions never shift the calendar date.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/**
 * Returns a new YYYY-MM-DD key shifted by `deltaDays` in local calendar time.
 */
export function addDays(dateKey: string, deltaDays: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return getLocalDateKey(date);
}

/**
 * Returns local weekday index: 0 (Sunday) .. 6 (Saturday).
 */
export function getWeekday(dateKey: string): number {
  return parseLocalDateKey(dateKey).getDay();
}

/**
 * Difference in whole local calendar days: (toKey - fromKey).
 */
export function diffDays(fromKey: string, toKey: string): number {
  const from = parseLocalDateKey(fromKey);
  const to = parseLocalDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}


export interface HeatmapCellData {
  dateKey: string;
  inRange: boolean;
  monthIndex: number;
  dayOfMonth: number;
  weekday: number;
}

export interface HeatmapMonthLabel {
  label: string;
  weekIndex: number;
}

export interface HeatmapGrid {
  weeks: HeatmapCellData[][];
  monthLabels: HeatmapMonthLabel[];
  startDateKey: string;
  endDateKey: string;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Builds a 7-row GitHub-style contribution heatmap grid covering the last 365 days
 * ending on `endDateKey` (aligned to `weekStart` = 0 Sun or 1 Mon).
 */
export function buildHeatmapGrid(endDateKey: string, weekStart: WeekStartDay = 0): HeatmapGrid {
  const startDateKey = addDays(endDateKey, -364); // 365 days inclusive
  const startWeekday = getWeekday(startDateKey);
  const leadingPad = (startWeekday - weekStart + 7) % 7;
  const gridStartKey = addDays(startDateKey, -leadingPad);

  const endWeekday = getWeekday(endDateKey);
  const trailingPad = (weekStart + 6 - endWeekday + 7) % 7;
  const gridEndKey = addDays(endDateKey, trailingPad);

  const totalDays = diffDays(gridStartKey, gridEndKey) + 1;
  const numWeeks = Math.ceil(totalDays / 7);

  const weeks: HeatmapCellData[][] = [];
  const monthLabels: HeatmapMonthLabel[] = [];
  let lastLabeledMonth = -1;

  for (let w = 0; w < numWeeks; w++) {
    const column: HeatmapCellData[] = [];
    for (let r = 0; r < 7; r++) {
      const offset = w * 7 + r;
      const dateKey = addDays(gridStartKey, offset);
      const d = parseLocalDateKey(dateKey);
      const inRange = dateKey >= startDateKey && dateKey <= endDateKey;
      const monthIndex = d.getMonth();
      const dayOfMonth = d.getDate();

      column.push({
        dateKey,
        inRange,
        monthIndex,
        dayOfMonth,
        weekday: d.getDay(),
      });
    }

    // Label the month on the first week where that month's 1st (or inRange start) appears
    const firstInRangeCell = column.find((c) => c.inRange);
    if (firstInRangeCell) {
      const targetCell = column.find((c) => c.inRange && c.dayOfMonth <= 7) ?? firstInRangeCell;
      if (targetCell.monthIndex !== lastLabeledMonth) {
        // Prevent crowding when the 1st label sits right at the very edge
        const prev = monthLabels[monthLabels.length - 1];
        if (!prev || w - prev.weekIndex >= 3) {
          monthLabels.push({
            label: MONTH_NAMES[targetCell.monthIndex],
            weekIndex: w,
          });
          lastLabeledMonth = targetCell.monthIndex;
        } else if (w === 0) {
          lastLabeledMonth = targetCell.monthIndex;
        }
      }
    }

    weeks.push(column);
  }

  return {
    weeks,
    monthLabels,
    startDateKey,
    endDateKey,
  };
}

export function formatReadableDate(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}


export function formatWeekdayShort(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseLocalDateKey(value);
  return !Number.isNaN(parsed.getTime()) && getLocalDateKey(parsed) === value;
}
