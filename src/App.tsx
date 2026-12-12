/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Moon, Plus, Sun } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { DailyCheckIn } from './components/DailyCheckIn';
import { HabitCard } from './components/HabitCard';
import { HabitFormModal, HabitFormValues } from './components/HabitFormModal';
import { HabitsView } from './components/HabitsView';
import { MobileBottomNav, MobileTopBar } from './components/MobileNav';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import {
  AppSettings,
  CATEGORIES,
  Habit,
  HabitCategory,
  NavTab,
  ThemeMode,
  WeekStartDay,
} from './types/habit';
import { formatReadableDate, getLocalDateKey } from './utils/date';
import {
  createSampleHabits,
  generateHabitId,
  loadHabits,
  loadSettings,
  saveHabits,
  saveSettings,
} from './utils/storage';
import { getHabitStats, isScheduledDay } from './utils/streak';

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Daily check-ins, active streaks, and annual habit consistency',
  },
  habits: {
    title: 'My Habits',
    subtitle: 'Create, organize, and archive your daily or weekly routines',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Long-term consistency patterns across weekdays and categories',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Appearance, calendar alignment, and local JSON backups',
  },
};

export default function App() {
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateKey());
  const [habits, setHabits] = useState<Habit[]>(() => loadHabits());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [categoryFilter, setCategoryFilter] = useState<'All' | HabitCategory>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  // Keep local todayKey accurate across midnight or tab focus changes
  useEffect(() => {
    const syncDate = () => {
      const current = getLocalDateKey();
      setTodayKey((prev) => {
        if (prev !== current) {
          setSelectedDate((sel) => (sel === prev ? current : sel));
          return current;
        }
        return prev;
      });
    };

    const interval = window.setInterval(syncDate, 60_000);
    window.addEventListener('focus', syncDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncDate);
    };
  }, []);

  // Apply theme class to <html> and persist settings
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    saveSettings(settings);
  }, [settings]);

  // Persist habits to localStorage whenever modified
  useEffect(() => {
    saveHabits(habits);
  }, [habits]);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const filteredDashboardHabits = useMemo(() => {
    if (categoryFilter === 'All') return activeHabits;
    return activeHabits.filter((h) => h.category === categoryFilter);
  }, [activeHabits, categoryFilter]);

  const categoryCounts = useMemo(() => {
    const counts: Record<'All' | HabitCategory, number> = {
      All: activeHabits.length,
      Health: 0,
      Learning: 0,
      Work: 0,
      Personal: 0,
    };
    for (const h of activeHabits) {
      counts[h.category] += 1;
    }
    return counts;
  }, [activeHabits]);

  const dashboardMetrics = useMemo(() => {
    const list = filteredDashboardHabits;
    if (list.length === 0) {
      return {
        dueToday: 0,
        doneToday: 0,
        activeStreaks: 0,
        avgRate30d: 0,
        totalCheckIns: 0,
      };
    }

    let dueToday = 0;
    let doneToday = 0;
    let activeStreaks = 0;
    let sumRate30d = 0;
    let totalCheckIns = 0;

    for (const h of list) {
      const stats = getHabitStats(h, todayKey);
      if (isScheduledDay(h, todayKey)) {
        dueToday += 1;
        if (stats.completedToday) doneToday += 1;
      }
      if (stats.currentStreak > 0) activeStreaks += 1;
      sumRate30d += stats.completionRate30d;
      totalCheckIns += stats.totalCompletions;
    }

    return {
      dueToday,
      doneToday,
      activeStreaks,
      avgRate30d: Math.round(sumRate30d / list.length),
      totalCheckIns,
    };
  }, [filteredDashboardHabits, todayKey]);

  const handleToggleDate = (habitId: string, dateKey: string) => {
    if (dateKey > todayKey) return;
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completions.includes(dateKey);
        const nextCompletions = exists
          ? h.completions.filter((d) => d !== dateKey)
          : [...h.completions, dateKey].sort();
        return { ...h, completions: nextCompletions };
      })
    );
  };

  const handleOpenCreateModal = () => {
    setEditingHabit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setIsModalOpen(true);
  };

  const handleSaveHabit = (values: HabitFormValues) => {
    if (editingHabit) {
      setHabits((prev) =>
        prev.map((h) =>
          h.id === editingHabit.id
            ? {
                ...h,
                name: values.name,
                description: values.description,
                category: values.category,
                frequency: values.frequency,
                targetDays: values.targetDays,
              }
            : h
        )
      );
    } else {
      const newHabit: Habit = {
        id: generateHabitId(),
        name: values.name,
        description: values.description,
        category: values.category,
        frequency: values.frequency,
        targetDays: values.targetDays,
        createdAt: todayKey,
        completions: [],
        archived: false,
      };
      setHabits((prev) => [newHabit, ...prev]);
    }
  };

  const handleToggleArchive = (habitId: string) => {
    setHabits((prev) =>
      prev.map((h) => (h.id === habitId ? { ...h, archived: !h.archived } : h))
    );
  };

  const handleDeleteHabit = (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  };

  const handleToggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleUpdateTheme = (theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  };

  const handleUpdateWeekStart = (weekStart: WeekStartDay) => {
    setSettings((prev) => ({ ...prev, weekStart }));
  };

  const headerMeta = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onCreateHabit={handleOpenCreateModal}
        activeHabitCount={activeHabits.length}
      />

      {/* Mobile Top Bar */}
      <MobileTopBar
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onCreateHabit={handleOpenCreateModal}
      />

      {/* Main Content Workspace */}
      <div className="pb-24 lg:pl-64 lg:pb-12">
        {/* Desktop Header */}
        <header className="hidden border-b border-slate-200 bg-white/80 backdrop-blur-md lg:sticky lg:top-0 lg:z-20 lg:flex lg:h-16 lg:items-center lg:justify-between lg:px-8 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
              {headerMeta.title}
            </h1>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="truncate text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {formatReadableDate(todayKey)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              <span>New Habit</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          {/* Mobile Page Heading */}
          <div className="mb-5 lg:hidden">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {headerMeta.title}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {headerMeta.subtitle}
            </p>
          </div>

          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Summary KPI Strip */}
              <section
                aria-label="Overview metrics"
                className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
              >
                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Due today
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {dashboardMetrics.doneToday}
                    <span className="text-sm font-normal text-slate-400 dark:text-slate-500">
                      /{dashboardMetrics.dueToday}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Active streaks
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {dashboardMetrics.activeStreaks}
                    <span className="text-sm font-normal text-slate-400 dark:text-slate-500">
                      /{filteredDashboardHabits.length}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    30-day rate
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {dashboardMetrics.avgRate30d}%
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total check-ins
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {dashboardMetrics.totalCheckIns}
                  </div>
                </div>
              </section>

              {/* Category Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Filter habits by category"
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800/80"
                >
                  {(['All', ...CATEGORIES] as const).map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCategoryFilter(cat)}
                        className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {cat} ({categoryCounts[cat]})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Minimalist Daily Check-In Grid */}
              <DailyCheckIn
                habits={filteredDashboardHabits}
                todayKey={todayKey}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onToggleDate={handleToggleDate}
                onCreateHabit={handleOpenCreateModal}
              />

              {/* Individual Habit Cards + 365-Day Heatmaps */}
              <section aria-label="Habit details and contribution heatmaps" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Habits & 365-Day Heatmaps
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {filteredDashboardHabits.length}{' '}
                    {filteredDashboardHabits.length === 1 ? 'habit' : 'habits'}
                  </span>
                </div>

                {filteredDashboardHabits.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {activeHabits.length === 0
                        ? 'You have no active habits yet'
                        : `No habits in ${categoryFilter}`}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Create a new habit or switch the category filter above.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenCreateModal}
                      className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                    >
                      <Plus className="h-4 w-4" />
                      New Habit
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredDashboardHabits.map((habit) => (
                      <HabitCard
                        key={habit.id}
                        habit={habit}
                        todayKey={todayKey}
                        weekStart={settings.weekStart}
                        onToggleDate={handleToggleDate}
                        onEdit={handleOpenEditModal}
                        onToggleArchive={handleToggleArchive}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'habits' && (
            <HabitsView
              habits={habits}
              todayKey={todayKey}
              onCreateHabit={handleOpenCreateModal}
              onEditHabit={handleOpenEditModal}
              onToggleArchive={handleToggleArchive}
              onDeleteHabit={handleDeleteHabit}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              habits={habits}
              todayKey={todayKey}
              weekStart={settings.weekStart}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              habits={habits}
              onUpdateTheme={handleUpdateTheme}
              onUpdateWeekStart={handleUpdateWeekStart}
              onImportHabits={(imported) => setHabits(imported)}
              onLoadSampleData={() => setHabits(createSampleHabits(todayKey))}
              onClearAllData={() => setHabits([])}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Create / Edit Habit Modal */}
      <HabitFormModal
        isOpen={isModalOpen}
        editingHabit={editingHabit}
        onClose={() => {
          setIsModalOpen(false);
          setEditingHabit(null);
        }}
        onSubmit={handleSaveHabit}
      />
    </div>
  );
}
