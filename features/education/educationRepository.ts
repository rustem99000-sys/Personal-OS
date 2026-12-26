import { fetchAllPages } from '../../lib/paging';
import { supabase } from '../../lib/supabase';
import type { SessionInput, StudySession, Subject, SubjectInput, Topic, TopicInput } from './types';

const SUBJECT_COLUMNS = 'id, user_id, name, exam_scope, created_at';
const TOPIC_COLUMNS = 'id, user_id, subject_id, name, status, difficulty, needs_review, notes, last_studied_at, created_at, updated_at';
const SESSION_COLUMNS = 'id, user_id, subject_id, topic_id, started_at, duration_seconds, question_count, correct_count, wrong_count, notes, created_at';

export async function listSubjects(): Promise<Subject[]> {
  return fetchAllPages<Subject>((from, to) =>
    supabase.from('subjects').select(SUBJECT_COLUMNS).order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createSubjects(userId: string, inputs: SubjectInput[]): Promise<Subject[]> {
  const { data, error } = await supabase
    .from('subjects')
    .insert(inputs.map((i) => ({ ...i, user_id: userId })))
    .select(SUBJECT_COLUMNS);
  if (error) throw error;
  return (data ?? []) as Subject[];
}

export async function updateSubject(id: string, input: SubjectInput): Promise<Subject> {
  const { data, error } = await supabase.from('subjects').update(input).eq('id', id).select(SUBJECT_COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Ders bulunamadı.');
  return data as Subject;
}

export async function deleteSubject(id: string): Promise<void> {
  const { data, error } = await supabase.from('subjects').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Ders bulunamadı.');
}

export async function listTopics(): Promise<Topic[]> {
  return fetchAllPages<Topic>((from, to) =>
    supabase.from('topics').select(TOPIC_COLUMNS).order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createTopic(userId: string, input: TopicInput): Promise<Topic> {
  const { data, error } = await supabase.from('topics').insert({ ...input, user_id: userId }).select(TOPIC_COLUMNS).single();
  if (error) throw error;
  return data as Topic;
}

export async function updateTopic(id: string, input: Partial<TopicInput>): Promise<Topic> {
  const { data, error } = await supabase.from('topics').update(input).eq('id', id).select(TOPIC_COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Konu bulunamadı.');
  return data as Topic;
}

export async function deleteTopic(id: string): Promise<void> {
  const { data, error } = await supabase.from('topics').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Konu bulunamadı.');
}

export async function listSessions(): Promise<StudySession[]> {
  return fetchAllPages<StudySession>((from, to) =>
    supabase.from('study_sessions').select(SESSION_COLUMNS).order('started_at', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createSession(userId: string, input: SessionInput): Promise<StudySession> {
  const { data, error } = await supabase.from('study_sessions').insert({ ...input, user_id: userId }).select(SESSION_COLUMNS).single();
  if (error) throw error;
  return data as StudySession;
}

export async function updateSession(id: string, input: SessionInput): Promise<StudySession> {
  const { data, error } = await supabase.from('study_sessions').update(input).eq('id', id).select(SESSION_COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Çalışma kaydı bulunamadı.');
  return data as StudySession;
}

export async function deleteSession(id: string): Promise<void> {
  const { data, error } = await supabase.from('study_sessions').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Çalışma kaydı bulunamadı.');
}
