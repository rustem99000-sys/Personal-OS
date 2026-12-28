import { fetchAllPages } from '../../lib/paging';
import { supabase } from '../../lib/supabase';
import { parseGoals } from './examValidation';
import type { EducationGoals, ExamInput, ExamItem, ExamResult } from './types';

const EXAM_COLUMNS = 'id, user_id, exam_type, name, taken_on, notes, created_at';
const ITEM_COLUMNS = 'exam_id, subject_id, correct, wrong, blank';

export async function listExams(): Promise<ExamResult[]> {
  return fetchAllPages<ExamResult>((from, to) =>
    supabase.from('exam_results').select(EXAM_COLUMNS).order('taken_on', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function listExamItems(): Promise<ExamItem[]> {
  return fetchAllPages<ExamItem>((from, to) =>
    supabase.from('exam_result_items').select(ITEM_COLUMNS).order('exam_id', { ascending: true }).order('subject_id', { ascending: true }).range(from, to),
  );
}

/** Deneme ve ders netleri veritabanında tek işlemde (atomik) kaydedilir. */
export async function saveExam(input: ExamInput): Promise<string> {
  const { data, error } = await supabase.rpc('save_exam', {
    p_exam_id: input.id,
    p_exam_type: input.exam_type,
    p_name: input.name,
    p_taken_on: input.taken_on,
    p_notes: input.notes,
    p_items: input.items,
  });
  if (error) throw error;
  return data as string;
}

export async function deleteExam(id: string): Promise<void> {
  const { data, error } = await supabase.from('exam_results').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Deneme bulunamadı.');
}

export async function getGoals(userId: string): Promise<EducationGoals> {
  const { data, error } = await supabase.from('user_settings').select('education_goals').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return parseGoals(data?.education_goals);
}

export async function saveGoals(userId: string, goals: EducationGoals): Promise<void> {
  const { data, error } = await supabase.from('user_settings').update({ education_goals: goals }).eq('user_id', userId).select('user_id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Ayar kaydı bulunamadı.');
}
