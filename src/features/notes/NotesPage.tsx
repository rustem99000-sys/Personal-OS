import { useMemo, useState } from 'react';
import { formatDate, todayISO } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { safeTimeZone, utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, SelectField } from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';
import { useToast } from '../../ui/Toast';
import { useProfile } from '../profile/useProfile';
import { JournalForm, NoteForm } from './NoteForms';
import { distinctCategories, distinctTags, excerpt, groupByDate, hasTag, matchesEntry, matchesNote, sortNotes } from './noteLogic';
import type { JournalEntry, JournalInput, Note, NoteInput } from './types';
import { useNotes } from './useNotes';

type Tab = 'notes' | 'journal';

export default function NotesPage() {
  const { profile } = useProfile();
  const tz = safeTimeZone(profile?.timezone);
  const today = todayISO(tz);
  const toast = useToast();
  const data = useNotes();
  const { notes, entries, tasks, projects } = data;

  const [tab, setTab] = useState<Tab>('notes');
  const [noteForm, setNoteForm] = useState<Note | 'new' | null>(null);
  const [entryForm, setEntryForm] = useState<JournalEntry | 'new' | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [tag, setTag] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const categories = useMemo(() => distinctCategories(notes), [notes]);
  const noteTags = useMemo(() => distinctTags(notes), [notes]);
  const entryTags = useMemo(() => distinctTags(entries), [entries]);
  const rangeBad = from !== '' && to !== '' && from > to;

  const shownNotes = useMemo(() => {
    const created = (n: Note) => utcToZoned(Date.parse(n.created_at), tz).date;
    return sortNotes(
      notes.filter(
        (n) =>
          matchesNote(n, query) &&
          (!category || n.category === category) &&
          (!tag || hasTag(n.tags, tag)) &&
          (!from || created(n) >= from) &&
          (!to || created(n) <= to),
      ),
    );
  }, [notes, query, category, tag, from, to, tz]);

  const shownEntries = useMemo(
    () => entries.filter((e) => matchesEntry(e, query) && (!tag || hasTag(e.tags, tag)) && (!from || e.entry_date >= from) && (!to || e.entry_date <= to)),
    [entries, query, tag, from, to],
  );
  const grouped = useMemo(() => groupByDate(shownEntries), [shownEntries]);

  const taskTitle = (id: string | null) => (id ? tasks.find((t) => t.id === id)?.title ?? null : null);
  const projectName = (id: string | null) => (id ? projects.find((p) => p.id === id)?.name ?? null : null);

  async function guarded(id: string, action: () => Promise<void>, fail: string) {
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      toast.push('error', `${fail} ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  async function saveNote(input: NoteInput) {
    if (noteForm === 'new') {
      await data.addNote(input);
      toast.push('success', 'Not eklendi.');
    } else if (noteForm) {
      await data.editNote(noteForm.id, input);
      toast.push('success', 'Not güncellendi.');
    }
    setNoteForm(null);
  }

  async function saveEntry(input: JournalInput) {
    if (entryForm === 'new') {
      await data.addEntry(input);
      toast.push('success', 'Günlük yazısı eklendi.');
    } else if (entryForm) {
      await data.editEntry(entryForm.id, input);
      toast.push('success', 'Günlük yazısı güncellendi.');
    }
    setEntryForm(null);
  }

  function clearFilters() {
    setQuery('');
    setCategory('');
    setTag('');
    setFrom('');
    setTo('');
  }
  const hasFilters = query !== '' || category !== '' || tag !== '' || from !== '' || to !== '';

  const filters = (
    <Card title="Ara ve filtrele">
      <div className="filters">
        <Field label="Ara" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        {tab === 'notes' && (
          <SelectField label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Tümü</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </SelectField>
        )}
        <SelectField label="Etiket" value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">Tümü</option>
          {(tab === 'notes' ? noteTags : entryTags).map((t) => <option key={t} value={t}>{t}</option>)}
        </SelectField>
        <Field label={tab === 'notes' ? 'Oluşturulma: başlangıç' : 'Tarih: başlangıç'} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label={tab === 'notes' ? 'Oluşturulma: bitiş' : 'Tarih: bitiş'} type="date" value={to} onChange={(e) => setTo(e.target.value)} error={rangeBad ? 'Bitiş, başlangıçtan önce olamaz.' : undefined} />
      </div>
      {hasFilters && <Button variant="secondary" onClick={clearFilters}>Filtreleri temizle</Button>}
    </Card>
  );

  return (
    <>
      <div className="page-head">
        <h1>Notlar ve günlük</h1>
      </div>

      {data.loading ? (
        <Spinner />
      ) : data.error ? (
        <Card>
          <p className="form-error" role="alert">{data.error}</p>
          <Button variant="secondary" onClick={() => void data.reload()}>Tekrar dene</Button>
        </Card>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Bölümler">
            <button type="button" className="tab" aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>Notlar ({notes.length})</button>
            <button type="button" className="tab" aria-pressed={tab === 'journal'} onClick={() => setTab('journal')}>Günlük ({entries.length})</button>
          </div>

          {tab === 'notes' && (
            <>
              <div className="page-head">
                <h2>Notlar</h2>
                <Button onClick={() => setNoteForm('new')}>Yeni not</Button>
              </div>
              {noteForm && (
                <Card title={noteForm === 'new' ? 'Yeni not' : 'Notu düzenle'}>
                  <NoteForm key={noteForm === 'new' ? 'new' : noteForm.id} initial={noteForm === 'new' ? undefined : noteForm} tasks={tasks} projects={projects} categories={categories} onSubmit={saveNote} onCancel={() => setNoteForm(null)} />
                </Card>
              )}
              {notes.length === 0 ? (
                <Card><EmptyState title="Henüz not yok" description="Fikirlerini, bilgilerini ve listelerini not olarak kaydet." action={<Button onClick={() => setNoteForm('new')}>Yeni not</Button>} /></Card>
              ) : (
                <>
                  {filters}
                  {shownNotes.length === 0 ? (
                    <Card><EmptyState title="Eşleşen not yok" description="Arama veya filtreleri değiştirmeyi dene." /></Card>
                  ) : (
                    <ul className="share-list">
                      {shownNotes.map((n) => {
                        const open = expanded === n.id;
                        const task = taskTitle(n.task_id);
                        const proj = projectName(n.project_id);
                        return (
                          <li key={n.id} className="card">
                            <button type="button" className="task-title" aria-expanded={open} onClick={() => setExpanded(open ? null : n.id)}>
                              {n.pinned ? '📌 ' : ''}{n.title || 'Başlıksız not'}
                            </button>
                            <div className="task-meta">
                              {n.category && <span className="badge">{n.category}</span>}
                              {n.tags.map((t) => <span key={t} className="badge badge-tag">#{t}</span>)}
                              {task && <span className="badge">Görev: {task}</span>}
                              {proj && <span className="badge">Proje: {proj}</span>}
                              <span className="badge">{formatDate(utcToZoned(Date.parse(n.updated_at), tz).date)}</span>
                            </div>
                            {open ? <p className="note-content">{n.content || 'İçerik yok.'}</p> : n.content && <p className="muted">{excerpt(n.content)}</p>}
                            <div className="task-actions">
                              <Button variant="secondary" disabled={busyId === n.id} onClick={() => void guarded(n.id, () => data.editNote(n.id, { pinned: !n.pinned }), 'Sabitleme güncellenemedi.')}>{n.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}</Button>
                              <Button variant="secondary" disabled={busyId === n.id} onClick={() => setNoteForm(n)}>Düzenle</Button>
                              <Button variant="secondary" disabled={busyId === n.id} onClick={() => {
                                if (!window.confirm('Bu not kalıcı olarak silinecek. Devam edilsin mi?')) return;
                                void guarded(n.id, async () => { await data.removeNote(n.id); toast.push('success', 'Not silindi.'); }, 'Not silinemedi.');
                              }}>Sil</Button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              )}
            </>
          )}

          {tab === 'journal' && (
            <>
              <div className="page-head">
                <h2>Günlük</h2>
                <Button onClick={() => setEntryForm('new')}>Yeni yazı</Button>
              </div>
              {entryForm && (
                <Card title={entryForm === 'new' ? 'Yeni günlük yazısı' : 'Yazıyı düzenle'}>
                  <JournalForm key={entryForm === 'new' ? 'new' : entryForm.id} initial={entryForm === 'new' ? undefined : entryForm} defaultDate={today} onSubmit={saveEntry} onCancel={() => setEntryForm(null)} />
                </Card>
              )}
              {entries.length === 0 ? (
                <Card><EmptyState title="Henüz günlük yazısı yok" description="Bugün nasıl geçti? İlk yazını ekle." action={<Button onClick={() => setEntryForm('new')}>Yeni yazı</Button>} /></Card>
              ) : (
                <>
                  {filters}
                  {grouped.length === 0 ? (
                    <Card><EmptyState title="Eşleşen yazı yok" description="Arama veya filtreleri değiştirmeyi dene." /></Card>
                  ) : (
                    grouped.map((g) => (
                      <section key={g.date}>
                        <h3 className="section-title">{formatDate(g.date)}</h3>
                        <ul className="share-list">
                          {g.entries.map((e) => (
                            <li key={e.id} className="card">
                              <strong>{e.title || 'Başlıksız yazı'}</strong>
                              <div className="task-meta">{e.tags.map((t) => <span key={t} className="badge badge-tag">#{t}</span>)}</div>
                              <p className="note-content">{e.content}</p>
                              <div className="task-actions">
                                <Button variant="secondary" disabled={busyId === e.id} onClick={() => setEntryForm(e)}>Düzenle</Button>
                                <Button variant="secondary" disabled={busyId === e.id} onClick={() => {
                                  if (!window.confirm('Bu günlük yazısı kalıcı olarak silinecek. Devam edilsin mi?')) return;
                                  void guarded(e.id, async () => { await data.removeEntry(e.id); toast.push('success', 'Yazı silindi.'); }, 'Yazı silinemedi.');
                                }}>Sil</Button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))
                  )}
                </>
              )}
            </>
          )}

          <p className="muted cal-note">Notların ve günlüğün yalnızca sana aittir. Yapay zekâ özelliği eklendiğinde bu yazılar varsayılan olarak yapay zekâya gönderilmeyecek.</p>
        </>
      )}
    </>
  );
}
