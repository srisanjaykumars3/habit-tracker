export type HabitCategory = 'Health' | 'Learning' | 'Work' | 'Personal';

export type HabitFrequency = 'daily' | 'specific_days';

export type NavTab = 'dashboard' | 'habits' | 'analytics' | 'settings';

export type ThemeMode = 'light' | 'dark';

export type WeekStartDay = 0 | 1; // 0 = Sunday, 1 = Monday

export interface Habit {
  id: string;
  name: string;
  description?: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  /** Weekday indices 0 (Sun) through 6 (Sat), used when frequency === 'specific_days' */
  targetDays: number[];
  /** Local YYYY-MM-DD creation date */
  createdAt: string;
  /** Sorted or set-like array of local YYYY-MM-DD completion dates */
  completions: string[];
  archived: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  weekStart: WeekStartDay;
}

export interface HabitStats {
  currentStreak: number;
  longestStreak: number;
  completionRate30d: number;
  completionRate90d: number;
  completionRateAll: number;
  totalCompletions: number;
  completedToday: boolean;
  scheduledToday: boolean;
}

export const CATEGORIES: HabitCategory[] = ['Health', 'Learning', 'Work', 'Personal'];

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
