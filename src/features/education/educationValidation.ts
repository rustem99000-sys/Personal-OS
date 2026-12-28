import { zonedTimeToUtc } from '../../lib/zoned';
import type { ExamScope, SessionInput, SubjectInput, TopicInput, TopicStatus } from './types';

const SCOPES: ExamScope[] = ['TYT', 'AYT', 'both'];
const STATUSES: TopicStatus[] = ['not_started', 'in_progress', 'completed'];

export interface SubjectFormValues { name: string; scope: string }
export interface SubjectFormErrors { name?: string; scope?: string }

export function validateSubjectForm(v: SubjectFormValues): { errors: SubjectFormErrors; input: SubjectInput | null } {
  const errors: SubjectFormErrors = {};
  const name = v.name.trim();
  const scope = SCOPES.find((s) => s === v.scope);
  if (!name) errors.name = 'Ders adı gerekli.';
  else if (name.length > 80) errors.name = 'Ders adı en fazla 80 karakter olabilir.';
  if (!scope) errors.scope = 'Geçersiz seçim.';
  if (Object.keys(errors).length > 0 || !scope) return { errors, input: null };
  return { errors, input: { name, exam_scope: scope } };
}

export interface TopicFormValues { name: string; status: string; difficulty: string; needsReview: boolean; notes: string }
export interface TopicFormErrors { name?: string; status?: string; difficulty?: string; notes?: string }

export function validateTopicForm(v: TopicFormValues, subjectId: string): { errors: TopicFormErrors; input: TopicInput | null } {
  const errors: TopicFormErrors = {};
  const name = v.name.trim();
  const notes = v.notes.trim();
  const status = STATUSES.find((s) => s === v.status);
  const difficulty = v.difficulty === '' ? null : Number(v.difficulty);
  if (!name) errors.name = 'Konu adı gerekli.';
  else if (name.length > 150) errors.name = 'Konu adı en fazla 150 karakter olabilir.';
  if (!status) errors.status = 'Geçersiz durum.';
  if (difficulty !== null && (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5)) errors.difficulty = 'Zorluk 1 ile 5 arasında olmalı.';
  if (notes.length > 2000) errors.notes = 'Not en fazla 2000 karakter olabilir.';
  if (Object.keys(errors).length > 0 || !status) return { errors, input: null };
  return {
    errors,
    input: { subject_id: subjectId, name, status, difficulty, needs_review: v.needsReview, notes: notes || null },
  };
}

export interface SessionFormValues {
  subjectId: string;
  topicId: string;
  date: string;
  time: string;
  minutes: string;
  questions: string;
  correct: string;
  wrong: string;
  notes: string;
}
export interface SessionFormErrors {
  subjectId?: string; date?: string; time?: string; minutes?: string; questions?: string; correct?: string; wrong?: string; notes?: string;
}

function parseCount(raw: string): number {
  return raw.trim() === '' ? 0 : Number(raw);
}

export function validateSessionForm(v: SessionFormValues, tz: string): { errors: SessionFormErrors; input: SessionInput | null } {
  const errors: SessionFormErrors = {};
  const minutes = Number(v.minutes);
  const questions = parseCount(v.questions);
  const correct = parseCount(v.correct);
  const wrong = parseCount(v.wrong);
  const notes = v.notes.trim();

  if (!v.subjectId) errors.subjectId = 'Ders seç.';
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (!v.time) errors.time = 'Saat gerekli.';
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) errors.minutes = 'Süre 1 ile 1440 dakika arasında, tam sayı olmalı.';
  const isCount = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100000;
  if (!isCount(questions)) errors.questions = 'Soru sayısı 0 veya daha büyük bir tam sayı olmalı.';
  if (!isCount(correct)) errors.correct = 'Doğru sayısı 0 veya daha büyük bir tam sayı olmalı.';
  if (!isCount(wrong)) errors.wrong = 'Yanlış sayısı 0 veya daha büyük bir tam sayı olmalı.';
  if (!errors.questions && !errors.correct && !errors.wrong && correct + wrong > questions) {
    errors.questions = 'Doğru + yanlış, toplam soru sayısını aşamaz.';
  }
  if (notes.length > 2000) errors.notes = 'Not en fazla 2000 karakter olabilir.';
  if (Object.keys(errors).length > 0) return { errors, input: null };

  return {
    errors,
    input: {
      subject_id: v.subjectId,
      topic_id: v.topicId || null,
      started_at: new Date(zonedTimeToUtc(v.date, v.time, tz)).toISOString(),
      duration_seconds: minutes * 60,
      question_count: questions,
      correct_count: correct,
      wrong_count: wrong,
      notes: notes || null,
    },
  };
}
