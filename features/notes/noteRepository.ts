import { fetchAllPages } from '../../lib/paging';
import { supabase } from '../../lib/supabase';
import type { JournalEntry, JournalInput, Note, NoteInput } from './types';

const NOTE = 'id, user_id, title, content, category, tags, pinned, task_id, project_id, created_at, updated_at';
const ENTRY = 'id, user_id, entry_date, title, content, tags, created_at, updated_at';

export async function listNotes(): Promise<Note[]> {
  return fetchAllPages<Note>((from, to) =>
    supabase.from('notes').select(NOTE).order('updated_at', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createNote(userId: string, input: NoteInput): Promise<Note> {
  const { data, error } = await supabase.from('notes').insert({ ...input, user_id: userId }).select(NOTE).single();
  if (error) throw error;
  return data as Note;
}

export async function updateNote(id: string, input: Partial<NoteInput>): Promise<Note> {
  const { data, error } = await supabase.from('notes').update(input).eq('id', id).select(NOTE).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Not bulunamadı.');
  return data as Note;
}

export async function deleteNote(id: string): Promise<void> {
  const { data, error } = await supabase.from('notes').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Not bulunamadı.');
}

export async function listEntries(): Promise<JournalEntry[]> {
  return fetchAllPages<JournalEntry>((from, to) =>
    supabase.from('journal_entries').select(ENTRY).order('entry_date', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createEntry(userId: string, input: JournalInput): Promise<JournalEntry> {
  const { data, error } = await supabase.from('journal_entries').insert({ ...input, user_id: userId }).select(ENTRY).single();
  if (error) throw error;
  return data as JournalEntry;
}

export async function updateEntry(id: string, input: JournalInput): Promise<JournalEntry> {
  const { data, error } = await supabase.from('journal_entries').update(input).eq('id', id).select(ENTRY).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Günlük yazısı bulunamadı.');
  return data as JournalEntry;
}

export async function deleteEntry(id: string): Promise<void> {
  const { data, error } = await supabase.from('journal_entries').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Günlük yazısı bulunamadı.');
}
