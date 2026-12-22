import type { Frequency, HabitInput } from './types';

export interface HabitFormValues {
  name: string;
  category: string;
  frequency: string;
  weekdays: number[];
  weeklyTarget: string;
}

export interface HabitFormErrors {
  name?: string;
  category?: string;
  frequency?: string;
  weekdays?: string;
  weeklyTarget?: string;
}

const FREQUENCIES: Frequency[] = ['daily', 'weekly', 'custom'];

export function validateHabitForm(v: HabitFormValues): { errors: HabitFormErrors; input: HabitInput | null } {
  const errors: HabitFormErrors = {};
  const name = v.name.trim();
  const category = v.category.trim();
  const target = Number(v.weeklyTarget);
  const frequency = FREQUENCIES.find((f) => f === v.frequency);

  if (!name) errors.name = 'Ad gerekli.';
  else if (name.length > 100) errors.name = 'Ad en fazla 100 karakter olabilir.';
  if (category.length > 50) errors.category = 'Kategori en fazla 50 karakter olabilir.';
  if (!frequency) errors.frequency = 'Geçersiz tekrar seçimi.';
  if (frequency === 'custom' && v.weekdays.length === 0) errors.weekdays = 'En az bir gün seç.';
  if (frequency === 'weekly' && (!Number.isInteger(target) || target < 1 || target > 7)) {
    errors.weeklyTarget = 'Haftalık hedef 1 ile 7 arasında olmalı.';
  }

  if (Object.keys(errors).length > 0 || !frequency) return { errors, input: null };

  return {
    errors,
    input: {
      name,
      category: category || null,
      frequency,
      weekdays: frequency === 'custom' ? [...new Set(v.weekdays)].sort((a, b) => a - b) : [],
      weekly_target: frequency === 'weekly' ? target : null,
    },
  };
}
