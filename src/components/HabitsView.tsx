import { Archive, ArchiveRestore, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES, Habit, HabitCategory } from '../types/habit';
import { CATEGORY_STYLES } from '../utils/categoryStyles';
import { formatReadableDate } from '../utils/date';
import { formatFrequency, getHabitStats } from '../utils/streak';

interface HabitsViewProps {
  habits: Habit[];
  todayKey: string;
  onCreateHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onToggleArchive: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

type SortKey = 'streak' | 'rate' | 'name' | 'newest';

export function HabitsView({
  habits,
  todayKey,
  onCreateHabit,
  onEditHabit,
  onToggleArchive,
  onDeleteHabit,
}: HabitsViewProps) {
  const [statusTab, setStatusTab] = useState<'active' | 'archived'>('active');
  const [categoryFilter, setCategoryFilter] = useState<'All' | HabitCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('streak');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeCount = useMemo(() => habits.filter((h) => !h.archived).length, [habits]);
  const archivedCount = useMemo(() => habits.filter((h) => h.archived).length, [habits]);

  const filteredHabits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = habits
      .filter((h) => (statusTab === 'archived' ? h.archived : !h.archived))
      .filter((h) => categoryFilter === 'All' || h.category === categoryFilter)
      .filter(
        (h) =>
          !query ||
          h.name.toLowerCase().includes(query) ||
          (h.description ?? '').toLowerCase().includes(query)
      )
      .map((habit) => ({
        habit,
        stats: getHabitStats(habit, todayKey),
      }));

    list.sort((a, b) => {
      switch (sortBy) {
        case 'streak':
          return b.stats.currentStreak - a.stats.currentStreak || b.stats.completionRate30d - a.stats.completionRate30d;
        case 'rate':
          return b.stats.completionRate30d - a.stats.completionRate30d || b.stats.currentStreak - a.stats.currentStreak;
        case 'name':
          return a.habit.name.localeCompare(b.habit.name);
        case 'newest':
          return b.habit.createdAt.localeCompare(a.habit.createdAt);
      }
    });

    return list;
  }, [habits, statusTab, categoryFilter, searchQuery, sortBy, todayKey]);

  return (
    <div className="space-y-5">
      {/* Toolbar: Active/Archived + Search + Sort */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Active / Archived segmented control */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setStatusTab('active');
                setConfirmDeleteId(null);
              }}
              className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                statusTab === 'active'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusTab('archived');
                setConfirmDeleteId(null);
              }}
              className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                statusTab === 'archived'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Archived ({archivedCount})
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search habits..."
                aria-label="Search habits"
                className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none sm:w-52 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort habits"
              className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="streak">Sort: Current streak</option>
              <option value="rate">Sort: 30-day rate</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="newest">Sort: Date created</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          {(['All', ...CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Habit Rows */}
      {filteredHabits.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {statusTab === 'archived'
              ? 'No archived habits'
              : searchQuery || categoryFilter !== 'All'
                ? 'No habits match your filters'
                : 'No habits yet'}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            {statusTab === 'archived'
              ? 'Archived habits appear here when you pause a routine without losing its history.'
              : 'Create a habit with a daily or weekly schedule to start building your streak.'}
          </p>
          {statusTab === 'active' && (
            <button
              type="button"
              onClick={onCreateHabit}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              New Habit
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
          {filteredHabits.map(({ habit, stats }) => {
            const catStyle = CATEGORY_STYLES[habit.category];
            const isConfirming = confirmDeleteId === habit.id;

            return (
              <div
                key={habit.id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-medium ${catStyle.textColor}`}>{habit.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFrequency(habit)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Since {formatReadableDate(habit.createdAt)}</span>
                  </div>

                  <h3 className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {habit.name}
                  </h3>
                  {habit.description && (
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {habit.description}
                    </p>
                  )}
                </div>

                {/* Metrics + Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-5 text-right font-mono tabular-nums">
                    <div>
                      <div className="text-[10px] font-sans text-slate-400 dark:text-slate-500">
                        Streak
                      </div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {stats.currentStreak}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400 dark:text-slate-500">
                        Best
                      </div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {stats.longestStreak}d
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-slate-400 dark:text-slate-500">
                        30d Rate
                      </div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {stats.completionRate30d}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      aria-label={`Edit ${habit.name}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleArchive(habit.id)}
                      aria-label={habit.archived ? `Restore ${habit.name}` : `Archive ${habit.name}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {habit.archived ? (
                        <>
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archive</span>
                        </>
                      )}
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteHabit(habit.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] rounded-lg border border-slate-200 px-2 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(habit.id)}
                        aria-label={`Delete ${habit.name}`}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
