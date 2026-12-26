import type { JournalEntry, Note } from './types';

const lower = (s: string) => s.toLocaleLowerCase('tr');

export function matchesNote(n: Note, query: string): boolean {
  const q = lower(query.trim());
  if (!q) return true;
  return lower([n.title, n.content, n.category ?? '', ...n.tags].join(' ')).includes(q);
}

export function matchesEntry(e: JournalEntry, query: string): boolean {
  const q = lower(query.trim());
  if (!q) return true;
  return lower([e.title ?? '', e.content, ...e.tags].join(' ')).includes(q);
}

/** Sabitlenenler önce, sonra en son güncellenen. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id));
}

export function sortEntries(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
}

export function distinctTags(items: { tags: string[] }[]): string[] {
  const seen = new Map<string, string>();
  for (const it of items) for (const t of it.tags) if (!seen.has(lower(t))) seen.set(lower(t), t);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}

export function hasTag(tags: string[], tag: string): boolean {
  return tags.some((t) => lower(t) === lower(tag));
}

export function distinctCategories(notes: Note[]): string[] {
  const seen = new Map<string, string>();
  for (const n of notes) if (n.category && !seen.has(lower(n.category))) seen.set(lower(n.category), n.category);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}

export function excerpt(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).trimEnd()}…`;
}

/** Günlük yazılarını tarihe göre gruplar (yeniden eskiye). */
export function groupByDate(entries: JournalEntry[]): { date: string; entries: JournalEntry[] }[] {
  const out: { date: string; entries: JournalEntry[] }[] = [];
  for (const e of sortEntries(entries)) {
    const last = out[out.length - 1];
    if (last && last.date === e.entry_date) last.entries.push(e);
    else out.push({ date: e.entry_date, entries: [e] });
  }
  return out;
}
