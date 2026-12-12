import { AppSettings, CATEGORIES, Habit } from '../types/habit';
import { addDays, getLocalDateKey, getWeekday, isValidDateKey } from './date';

const HABITS_STORAGE_KEY = 'cadence_habits_v1';
const INITIALIZED_STORAGE_KEY = 'cadence_initialized_v1';
const SETTINGS_STORAGE_KEY = 'cadence_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  weekStart: 1, // Monday
};

/**
 * Deterministic pseudo-random helper so initial sample habits have realistic,
 * stable completion patterns relative to today's local date.
 */
function deterministicHit(seed: number, dayOffset: number, probability: number): boolean {
  const val = Math.sin(seed * 9301 + dayOffset * 49297 + 233) * 10000;
  const frac = val - Math.floor(val);
  return frac < probability;
}

export function createSampleHabits(todayKey: string = getLocalDateKey()): Habit[] {
  const created180 = addDays(todayKey, -180);
  const created120 = addDays(todayKey, -120);

  const buildCompletions = (
    startOffset: number,
    seed: number,
    baseProb: number,
    recentStreakDays: number,
    allowedDays?: number[]
  ): string[] => {
    const list: string[] = [];
    for (let i = startOffset; i >= 1; i--) {
      const key = addDays(todayKey, -i);
      const wd = getWeekday(key);
      if (allowedDays && !allowedDays.includes(wd)) continue;
      if (i <= recentStreakDays || deterministicHit(seed, i, baseProb)) {
        list.push(key);
      }
    }
    return list;
  };

  return [
    {
      id: 'habit-morning-run',
      name: 'Morning Run (30 min)',
      description: 'Zone 2 aerobic run before breakfast',
      category: 'Health',
      frequency: 'specific_days',
      targetDays: [1, 3, 5, 6], // Mon, Wed, Fri, Sat
      createdAt: created180,
      completions: buildCompletions(180, 11, 0.78, 12, [1, 3, 5, 6]),
      archived: false,
    },
    {
      id: 'habit-read-25',
      name: 'Read 25 Pages',
      description: 'Non-fiction or technical books without phone nearby',
      category: 'Learning',
      frequency: 'daily',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt: created180,
      completions: buildCompletions(180, 23, 0.82, 9),
      archived: false,
    },
    {
      id: 'habit-deep-work',
      name: '90-Min Deep Work Block',
      description: 'Single-task focus block with Slack closed',
      category: 'Work',
      frequency: 'specific_days',
      targetDays: [1, 2, 3, 4, 5], // Weekdays
      createdAt: created120,
      completions: buildCompletions(120, 37, 0.85, 6, [1, 2, 3, 4, 5]),
      archived: false,
    },
    {
      id: 'habit-evening-journal',
      name: 'Evening Reflection',
      description: 'Write 3 lines on progress and tomorrow’s top priority',
      category: 'Personal',
      frequency: 'daily',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt: created120,
      completions: buildCompletions(120, 53, 0.72, 4),
      archived: false,
    },
  ];
}

export function loadHabits(): Habit[] {
  try {
    const initialized = localStorage.getItem(INITIALIZED_STORAGE_KEY);
    const raw = localStorage.getItem(HABITS_STORAGE_KEY);

    if (!initialized && !raw) {
      const sample = createSampleHabits();
      saveHabits(sample);
      return sample;
    }

    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sanitizeHabits(parsed);
  } catch {
    return [];
  }
}

export function saveHabits(habits: Habit[]): void {
  try {
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
    localStorage.setItem(INITIALIZED_STORAGE_KEY, 'true');
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      return {
        ...DEFAULT_SETTINGS,
        theme: prefersDark ? 'dark' : 'light',
      };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_SETTINGS;
    }
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      weekStart: parsed.weekStart === 0 ? 0 : 1,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function generateHabitId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `habit-${crypto.randomUUID()}`;
  }
  return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sanitizeHabits(input: unknown[]): Habit[] {
  const validCategories = new Set<string>(CATEGORIES);
  const todayKey = getLocalDateKey();
  const seenIds = new Set<string>();
  const results: Habit[] = [];

  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.name !== 'string' || !obj.name.trim()) continue;

    const category =
      typeof obj.category === 'string' && validCategories.has(obj.category)
        ? (obj.category as Habit['category'])
        : 'Personal';

    let frequency: Habit['frequency'] =
      obj.frequency === 'specific_days' ? 'specific_days' : 'daily';

    const rawDays = Array.isArray(obj.targetDays) ? obj.targetDays : [0, 1, 2, 3, 4, 5, 6];
    let targetDays = Array.from(
      new Set(
        rawDays
          .map((d) => Number(d))
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      )
    ).sort((a, b) => a - b);

    if (frequency === 'specific_days' && targetDays.length === 0) {
      frequency = 'daily';
      targetDays = [0, 1, 2, 3, 4, 5, 6];
    }

    const createdAt =
      typeof obj.createdAt === 'string' && isValidDateKey(obj.createdAt)
        ? obj.createdAt
        : todayKey;

    const rawCompletions = Array.isArray(obj.completions) ? obj.completions : [];
    const completions = Array.from(
      new Set(
        rawCompletions.filter(
          (c): c is string => typeof c === 'string' && isValidDateKey(c)
        )
      )
    ).sort();

    let id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : generateHabitId();
    while (seenIds.has(id)) {
      id = generateHabitId();
    }
    seenIds.add(id);

    results.push({
      id,
      name: obj.name.trim().slice(0, 80),
      description:
        typeof obj.description === 'string' ? obj.description.trim().slice(0, 200) : '',
      category,
      frequency,
      targetDays: frequency === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : targetDays,
      createdAt,
      completions,
      archived: Boolean(obj.archived),
    });
  }

  return results;
}

