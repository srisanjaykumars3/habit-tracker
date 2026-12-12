import { HabitCategory } from '../types/habit';

export interface CategoryVisualConfig {
  label: HabitCategory;
  textColor: string;
  checkBg: string;
  checkBorder: string;
  heatmapFilled: string;
  barFill: string;
}

export const CATEGORY_STYLES: Record<HabitCategory, CategoryVisualConfig> = {
  Health: {
    label: 'Health',
    textColor: 'text-emerald-700 dark:text-emerald-400',
    checkBg: 'bg-emerald-600 dark:bg-emerald-500',
    checkBorder: 'border-emerald-600 dark:border-emerald-500',
    heatmapFilled: 'bg-emerald-600 dark:bg-emerald-500',
    barFill: 'bg-emerald-600 dark:bg-emerald-500',
  },
  Learning: {
    label: 'Learning',
    textColor: 'text-sky-700 dark:text-sky-400',
    checkBg: 'bg-sky-600 dark:bg-sky-500',
    checkBorder: 'border-sky-600 dark:border-sky-500',
    heatmapFilled: 'bg-sky-600 dark:bg-sky-500',
    barFill: 'bg-sky-600 dark:bg-sky-500',
  },
  Work: {
    label: 'Work',
    textColor: 'text-amber-700 dark:text-amber-400',
    checkBg: 'bg-amber-600 dark:bg-amber-500',
    checkBorder: 'border-amber-600 dark:border-amber-500',
    heatmapFilled: 'bg-amber-500 dark:bg-amber-400',
    barFill: 'bg-amber-500 dark:bg-amber-400',
  },
  Personal: {
    label: 'Personal',
    textColor: 'text-violet-700 dark:text-violet-400',
    checkBg: 'bg-violet-600 dark:bg-violet-500',
    checkBorder: 'border-violet-600 dark:border-violet-500',
    heatmapFilled: 'bg-violet-600 dark:bg-violet-500',
    barFill: 'bg-violet-600 dark:bg-violet-500',
  },
};
