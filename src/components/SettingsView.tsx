import { Download, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { AppSettings, Habit, ThemeMode, WeekStartDay } from '../types/habit';
import { getLocalDateKey } from '../utils/date';
import { sanitizeHabits } from '../utils/storage';

interface SettingsViewProps {
  settings: AppSettings;
  habits: Habit[];
  onUpdateTheme: (theme: ThemeMode) => void;
  onUpdateWeekStart: (weekStart: WeekStartDay) => void;
  onImportHabits: (habits: Habit[]) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
}

export function SettingsView({
  settings,
  habits,
  onUpdateTheme,
  onUpdateWeekStart,
  onImportHabits,
  onLoadSampleData,
  onClearAllData,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const payload = {
      app: 'Cadence Habit Tracker',
      exportedAt: new Date().toISOString(),
      habits,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-backup-${getLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', message: `Exported ${habits.length} habits to JSON.` });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Backup file is too large (max 5 MB).' });
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawArray = Array.isArray(parsed) ? parsed : parsed?.habits;
      if (!Array.isArray(rawArray)) {
        setFeedback({ type: 'error', message: 'Invalid backup format: expected a list of habits.' });
        return;
      }
      const cleaned = sanitizeHabits(rawArray);
      if (cleaned.length === 0 && rawArray.length > 0) {
        setFeedback({ type: 'error', message: 'No valid habit entries found in file.' });
        return;
      }
      onImportHabits(cleaned);
      setFeedback({ type: 'success', message: `Imported ${cleaned.length} habits successfully.` });
    } catch {
      setFeedback({ type: 'error', message: 'Could not parse JSON file.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Appearance & Calendar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Preferences
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Display theme and calendar alignment preferences saved locally in your browser.
        </p>

        <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
          {/* Theme */}
          <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">Theme</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Choose between light and dark surface contrast
              </div>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onUpdateTheme('light')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3.5 text-xs font-medium transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateTheme('dark')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3.5 text-xs font-medium transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Week Start */}
          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Week starts on
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Aligns 365-day heatmaps and weekday analytics charts
              </div>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onUpdateWeekStart(1)}
                className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors ${
                  settings.weekStart === 1
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Monday
              </button>
              <button
                type="button"
                onClick={() => onUpdateWeekStart(0)}
                className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors ${
                  settings.weekStart === 0
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Sunday
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Data Backup & Storage */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Data & Backups
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          All habits and check-ins are stored locally in your browser’s localStorage. Export a JSON snapshot anytime.
        </p>

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onLoadSampleData();
              setFeedback({ type: 'success', message: 'Loaded starter sample habits.' });
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Load Sample Habits</span>
          </button>
        </div>

        {/* Clear All Data */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Clear all data
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Permanently remove all {habits.length} habits and check-in history from this browser
              </div>
            </div>

            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmReset(false);
                    setFeedback({ type: 'success', message: 'All habit data cleared.' });
                  }}
                  className="min-h-[38px] rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-red-200 px-3.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Data</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
