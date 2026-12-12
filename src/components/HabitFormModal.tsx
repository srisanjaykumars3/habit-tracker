import { X } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useEffect, useState } from 'react';
import {
  CATEGORIES,
  Habit,
  HabitCategory,
  HabitFrequency,
  WEEKDAYS_SHORT,
} from '../types/habit';

export interface HabitFormValues {
  name: string;
  description: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  targetDays: number[];
}

interface HabitFormModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSubmit: (values: HabitFormValues) => void;
}

export function HabitFormModal({
  isOpen,
  editingHabit,
  onClose,
  onSubmit,
}: HabitFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [targetDays, setTargetDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description ?? '');
      setCategory(editingHabit.category);
      setFrequency(editingHabit.frequency);
      setTargetDays(
        editingHabit.targetDays.length > 0 ? editingHabit.targetDays : [1, 2, 3, 4, 5]
      );
    } else {
      setName('');
      setDescription('');
      setCategory('Health');
      setFrequency('daily');
      setTargetDays([1, 2, 3, 4, 5]);
    }
    setError('');
  }, [isOpen, editingHabit]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleDay = (dayIdx: number) => {
    setTargetDays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a habit name.');
      return;
    }
    if (frequency === 'specific_days' && targetDays.length === 0) {
      setError('Select at least one day of the week.');
      return;
    }

    onSubmit({
      name: trimmed,
      description: description.trim(),
      category,
      frequency,
      targetDays: frequency === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : targetDays,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2
            id="habit-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingHabit ? 'Edit Habit' : 'Create Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Habit Name */}
          <div>
            <label
              htmlFor="habit-name-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Habit name
            </label>
            <input
              id="habit-name-input"
              type="text"
              autoFocus
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Morning Run, Read 25 Pages, Deep Work"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="habit-desc-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Cue or note (optional)
            </label>
            <input
              id="habit-desc-input"
              type="text"
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Right after morning coffee"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
            />
          </div>

          {/* Category Selector */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 sm:grid-cols-4 dark:bg-slate-800">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[38px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Frequency */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Target frequency
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setFrequency('daily')}
                className={`min-h-[38px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  frequency === 'daily'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Every day
              </button>
              <button
                type="button"
                onClick={() => setFrequency('specific_days')}
                className={`min-h-[38px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  frequency === 'specific_days'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Specific days
              </button>
            </div>

            {frequency === 'specific_days' && (
              <div className="mt-3 space-y-2.5">
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAYS_SHORT.map((label, idx) => {
                    const selected = targetDays.includes(idx);
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          toggleDay(idx);
                          if (error) setError('');
                        }}
                        aria-pressed={selected}
                        className={`min-h-[42px] rounded-lg border text-xs font-medium transition-colors ${
                          selected
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Presets:</span>
                  <button
                    type="button"
                    onClick={() => setTargetDays([1, 2, 3, 4, 5])}
                    className="underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                  >
                    Weekdays
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setTargetDays([0, 6])}
                    className="underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                  >
                    Weekends
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setTargetDays([1, 3, 5])}
                    className="underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-slate-200"
                  >
                    Mon / Wed / Fri
                  </button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-lg bg-emerald-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              {editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
