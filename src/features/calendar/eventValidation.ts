import { addDays, isRecurrence } from '../../lib/dates';
import { zonedTimeToUtc } from '../../lib/zoned';
import type { EventInput } from './types';

export interface EventFormValues {
  title: string;
  description: string;
  category: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  recurrence: string;
}

export interface EventFormErrors {
  title?: string;
  description?: string;
  category?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  recurrence?: string;
}

export function validateEventForm(v: EventFormValues, tz: string): { errors: EventFormErrors; input: EventInput | null } {
  const errors: EventFormErrors = {};
  const title = v.title.trim();
  const description = v.description.trim();
  const category = v.category.trim();

  if (!title) errors.title = 'Başlık gerekli.';
  else if (title.length > 200) errors.title = 'Başlık en fazla 200 karakter olabilir.';
  if (description.length > 2000) errors.description = 'Açıklama en fazla 2000 karakter olabilir.';
  if (category.length > 50) errors.category = 'Kategori en fazla 50 karakter olabilir.';
  if (!v.startDate) errors.startDate = 'Başlangıç tarihi gerekli.';
  if (!v.endDate) errors.endDate = 'Bitiş tarihi gerekli.';
  if (!v.allDay) {
    if (!v.startTime) errors.startTime = 'Başlangıç saati gerekli.';
    if (!v.endTime) errors.endTime = 'Bitiş saati gerekli.';
  }
  if (v.recurrence && !isRecurrence(v.recurrence)) errors.recurrence = 'Geçersiz tekrar seçimi.';

  let start = NaN;
  let end = NaN;
  if (!errors.startDate && !errors.endDate && !errors.startTime && !errors.endTime) {
    if (v.allDay) {
      start = zonedTimeToUtc(v.startDate, '00:00', tz);
      end = zonedTimeToUtc(addDays(v.endDate, 1), '00:00', tz); // bitiş günü dahil, bitiş anı ertesi gün 00:00
      if (v.endDate < v.startDate) errors.endDate = 'Bitiş tarihi başlangıçtan önce olamaz.';
    } else {
      start = zonedTimeToUtc(v.startDate, v.startTime, tz);
      end = zonedTimeToUtc(v.endDate, v.endTime, tz);
      if (end <= start) errors.endDate = 'Bitiş, başlangıçtan sonra olmalı.';
    }
  }

  if (Object.keys(errors).length > 0 || Number.isNaN(start) || Number.isNaN(end)) return { errors, input: null };

  return {
    errors,
    input: {
      title,
      description: description || null,
      category: category || null,
      starts_at: new Date(start).toISOString(),
      ends_at: new Date(end).toISOString(),
      all_day: v.allDay,
      recurrence_rule: v.recurrence || null,
    },
  };
}
