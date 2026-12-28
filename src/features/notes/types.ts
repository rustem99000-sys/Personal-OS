export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string | null;
  tags: string[];
  pinned: boolean;
  task_id: string | null;
  project_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface NoteInput {
  title: string;
  content: string;
  category: string | null;
  tags: string[];
  pinned: boolean;
  task_id: string | null;
  project_id: string | null;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  entry_date: string;
  title: string | null;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface JournalInput {
  entry_date: string;
  title: string | null;
  content: string;
  tags: string[];
}

export const MAX_CONTENT = 50000;
