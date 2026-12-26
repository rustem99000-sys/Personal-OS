export type ExamScope = 'TYT' | 'AYT' | 'both';
export type TopicStatus = 'not_started' | 'in_progress' | 'completed';

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  exam_scope: ExamScope;
  created_at: string;
}

export interface Topic {
  id: string;
  user_id: string;
  subject_id: string;
  name: string;
  status: TopicStatus;
  difficulty: number | null;
  needs_review: boolean;
  notes: string | null;
  last_studied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string | null;
  started_at: string;
  duration_seconds: number;
  question_count: number;
  correct_count: number;
  wrong_count: number;
  notes: string | null;
  created_at: string;
}

export interface SubjectInput { name: string; exam_scope: ExamScope }

export interface TopicInput {
  subject_id: string;
  name: string;
  status: TopicStatus;
  difficulty: number | null;
  needs_review: boolean;
  notes: string | null;
}

export interface SessionInput {
  subject_id: string;
  topic_id: string | null;
  started_at: string;
  duration_seconds: number;
  question_count: number;
  correct_count: number;
  wrong_count: number;
  notes: string | null;
}

export const SCOPE_LABELS: Record<ExamScope, string> = { TYT: 'TYT', AYT: 'AYT', both: 'TYT + AYT' };
export const STATUS_LABELS: Record<TopicStatus, string> = {
  not_started: 'Başlanmadı',
  in_progress: 'Devam ediyor',
  completed: 'Tamamlandı',
};
export const DIFFICULTY_LABELS: Record<number, string> = { 1: 'Çok kolay', 2: 'Kolay', 3: 'Orta', 4: 'Zor', 5: 'Çok zor' };

/** Kullanıcının dilediği zaman eklediği hazır ders listesi (kapsamlar düzenlenebilir). */
export const DEFAULT_SUBJECTS: SubjectInput[] = [
  { name: 'Matematik', exam_scope: 'both' },
  { name: 'Geometri', exam_scope: 'both' },
  { name: 'Fizik', exam_scope: 'both' },
  { name: 'Kimya', exam_scope: 'both' },
  { name: 'Biyoloji', exam_scope: 'both' },
  { name: 'Türkçe', exam_scope: 'TYT' },
  { name: 'Edebiyat', exam_scope: 'AYT' },
  { name: 'Tarih', exam_scope: 'both' },
  { name: 'Coğrafya', exam_scope: 'both' },
  { name: 'Felsefe', exam_scope: 'both' },
];

export type ExamType = 'TYT' | 'AYT';

export interface ExamResult {
  id: string;
  user_id: string;
  exam_type: ExamType;
  name: string | null;
  taken_on: string;
  notes: string | null;
  created_at: string;
}

export interface ExamItem {
  exam_id: string;
  subject_id: string;
  correct: number;
  wrong: number;
  blank: number;
}

export interface ExamItemInput {
  subject_id: string;
  correct: number;
  wrong: number;
  blank: number;
}

export interface ExamInput {
  id: string | null;
  exam_type: ExamType;
  name: string | null;
  taken_on: string;
  notes: string | null;
  items: ExamItemInput[];
}

export interface EducationGoals {
  daily_minutes?: number;
  weekly_minutes?: number;
  target_net_tyt?: number;
  target_net_ayt?: number;
}
