import { useEffect, useMemo, useRef, useState } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { todayISO } from '../../lib/dates';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { SelectField } from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';
import { useToast } from '../../ui/Toast';
import { useProfile } from '../profile/useProfile';
import { listGoals, listProjects } from '../goals/goalRepository';
import type { Goal, Project } from '../goals/types';
import { TaskForm } from './TaskForm';
import { TaskItem } from './TaskItem';
import { VIEW_LABELS, matchesQuery, matchesView, sortTasks } from './taskFilters';
import type { TaskSort, TaskView } from './taskFilters';
import { PRIORITY_LABELS } from './types';
import type { Subtask, Task } from './types';
import { useTasks } from './useTasks';

const VIEWS: TaskView[] = ['open', 'today', 'overdue', 'upcoming', 'completed', 'all'];

export default function TasksPage() {
  const { profile } = useProfile();
  const today = todayISO(profile?.timezone);
  const toast = useToast();
  const { tasks, subtasks, loading, error, reload, create, update, remove, toggleComplete, addSubtask, toggleSubtask, removeSubtask } = useTasks();

  const [view, setView] = useState<TaskView>('open');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState<TaskSort>('due');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<{ goals: Goal[]; projects: Project[] }>({ goals: [], projects: [] });

  useEffect(() => {
    let active = true;
    Promise.all([listGoals(), listProjects()])
      .then(([goals, projects]) => {
        if (active) setLinks({ goals, projects });
      })
      .catch(() => {
        /* bağlantı seçenekleri alınamazsa görevler yine de çalışır */
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.category).filter((c): c is string => !!c))).sort((a, b) => a.localeCompare(b, 'tr')),
    [tasks],
  );

  const subtasksByTask = useMemo(() => {
    const map = new Map<string, Subtask[]>();
    for (const s of subtasks) {
      const list = map.get(s.task_id);
      if (list) list.push(s);
      else map.set(s.task_id, [s]);
    }
    return map;
  }, [subtasks]);

  const counts = useMemo(() => {
    const out = {} as Record<TaskView, number>;
    for (const v of VIEWS) out[v] = tasks.filter((t) => matchesView(t, v, today)).length;
    return out;
  }, [tasks, today]);

  const visible = useMemo(() => {
    const filtered = tasks.filter(
      (t) =>
        matchesView(t, view, today) &&
        matchesQuery(t, query) &&
        (!category || t.category === category) &&
        (!priority || t.priority === Number(priority)),
    );
    return sortTasks(filtered, sort);
  }, [tasks, view, today, query, category, priority, sort]);

  function openForm(target: Task | 'new') {
    setEditing(target);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  async function run(id: string, action: () => Promise<void>, failMessage: string) {
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      toast.push('error', `${failMessage} ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSave(input: Parameters<typeof create>[0]) {
    if (editing === 'new') {
      await create(input);
      toast.push('success', 'Görev eklendi.');
    } else if (editing) {
      await update(editing.id, input);
      toast.push('success', 'Görev güncellendi.');
    }
    setEditing(null);
  }

  function handleToggle(task: Task) {
    void run(
      task.id,
      async () => {
        const result = await toggleComplete(task, today);
        if (result.recurrenceFailed) toast.push('error', 'Görev tamamlandı ama sonraki tekrarı oluşturulamadı. Görevi elle yeniden ekle.');
        else if (result.recurrenceCreated) toast.push('success', 'Görev tamamlandı, sonraki tekrarı oluşturuldu.');
      },
      'İşlem tamamlanamadı.',
    );
  }

  function handleDelete(task: Task) {
    if (!window.confirm(`"${task.title}" görevi ve alt görevleri kalıcı olarak silinecek. Devam edilsin mi?`)) return;
    void run(
      task.id,
      async () => {
        await remove(task.id);
        if (expandedId === task.id) setExpandedId(null);
        toast.push('success', 'Görev silindi.');
      },
      'Görev silinemedi.',
    );
  }

  const hasFilters = query.trim() !== '' || category !== '' || priority !== '';

  return (
    <>
      <div className="page-head">
        <h1>Görevler</h1>
        <Button onClick={() => openForm('new')}>Yeni görev</Button>
      </div>

      {editing && (
        <div ref={formRef}>
          <Card title={editing === 'new' ? 'Yeni görev' : 'Görevi düzenle'}>
            <TaskForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing} goals={links.goals} projects={links.projects} onSubmit={handleSave} onCancel={() => setEditing(null)} />
          </Card>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card>
          <p className="form-error" role="alert">{error}</p>
          <Button variant="secondary" onClick={() => void reload()}>Tekrar dene</Button>
        </Card>
      ) : tasks.length === 0 ? (
        <Card>
          <EmptyState title="Henüz görev yok" description="İlk görevini ekleyerek başla." action={<Button onClick={() => openForm('new')}>Yeni görev</Button>} />
        </Card>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Görev görünümü">
            {VIEWS.map((v) => (
              <button key={v} type="button" className="tab" aria-pressed={view === v} onClick={() => setView(v)}>
                {VIEW_LABELS[v]} <span className="tab-count">{counts[v]}</span>
              </button>
            ))}
          </div>

          <div className="filters">
            <div className="field">
              <label htmlFor="task-search">Ara</label>
              <input id="task-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Başlık, açıklama, etiket…" />
            </div>
            <SelectField label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Tümü</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </SelectField>
            <SelectField label="Öncelik" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="">Tümü</option>
              {[4, 3, 2, 1].map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </SelectField>
            <SelectField label="Sırala" value={sort} onChange={(e) => setSort(e.target.value as TaskSort)}>
              <option value="due">Son tarih</option>
              <option value="priority">Öncelik</option>
              <option value="created">Eklenme tarihi</option>
              <option value="title">Başlık</option>
            </SelectField>
          </div>

          {visible.length === 0 ? (
            <Card>
              <EmptyState
                title="Eşleşen görev yok"
                description={hasFilters ? 'Arama veya filtreleri değiştirmeyi dene.' : `"${VIEW_LABELS[view]}" görünümünde görev yok.`}
              />
            </Card>
          ) : (
            <ul className="task-list">
              {visible.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  subtasks={subtasksByTask.get(task.id) ?? []}
                  today={today}
                  goalName={links.goals.find((g) => g.id === task.goal_id)?.title}
                  projectName={links.projects.find((p) => p.id === task.project_id)?.name}
                  busy={busyId === task.id}
                  expanded={expandedId === task.id}
                  onExpand={() => setExpandedId((cur) => (cur === task.id ? null : task.id))}
                  onToggle={() => handleToggle(task)}
                  onEdit={() => openForm(task)}
                  onDelete={() => handleDelete(task)}
                  onAddSubtask={(title) => addSubtask(task.id, title)}
                  onToggleSubtask={(s) => void run(task.id, () => toggleSubtask(s), 'Alt görev güncellenemedi.')}
                  onDeleteSubtask={(s) => void run(task.id, () => removeSubtask(s.id), 'Alt görev silinemedi.')}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
