import { BarChart3, CheckSquare, LayoutDashboard, Moon, Plus, Settings, Sun } from 'lucide-react';
import { NavTab, ThemeMode } from '../types/habit';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onCreateHabit: () => void;
  activeHabitCount: number;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'habits', label: 'My Habits', icon: CheckSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onCreateHabit,
  activeHabitCount,
}: SidebarProps) {
  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white dark:lg:border-slate-800 dark:lg:bg-slate-900">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-6 dark:border-slate-800">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <rect x="2.5" y="2.5" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.45" />
            <rect x="11.5" y="2.5" width="6" height="6" rx="1.5" fill="currentColor" />
            <rect x="2.5" y="11.5" width="6" height="6" rx="1.5" fill="currentColor" />
            <rect x="11.5" y="11.5" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.75" />
          </svg>
        </div>
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
          Cadence
        </span>
      </div>

      {/* Primary Action */}
      <div className="px-4 pt-5 pb-2">
        <button
          type="button"
          onClick={onCreateHabit}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[42px] w-full items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                isActive
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.id === 'habits' && (
                <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                  {activeHabitCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Theme Footer */}
      <div className="border-t border-slate-100 p-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-2 whitespace-nowrap">
            {theme === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" />
            )}
            <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">Switch</span>
        </button>
      </div>
    </aside>
  );
}
