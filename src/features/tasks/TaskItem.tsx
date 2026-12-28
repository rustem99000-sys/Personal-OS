import { useState } from 'react';
import type { FormEvent } from 'react';
import { RECURRENCE_LABELS, formatDate, isRecurrence } from '../../lib/dates';
import { Button } from '../../ui/Button';
import { PRIORITY_LABELS } from './types';
import type { Subtask, Task } from './types';

interface Props {
  task: Task;
  subtasks: Subtask[];
  today: string;
  goalName?: string;
  projectName?: string;
  busy: boolean;
  expanded: boolean;
  onExpand: () => void;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddSubtask: (title: string) => Promise<void>;
  onToggleSubtask: (sub: Subtask) => void;
  onDeleteSubtask: (sub: Subtask) => void;
}

export function TaskItem({
  task, subtasks, today, goalName, projectName, busy, expanded, onExpand, onToggle, onEdit, onDelete, onAddSubtask, onToggleSubtask, onDeleteSubtask,
}: Props) {
  const [newSub, setNewSub] = useState('');
  const [subBusy, setSubBusy] = useState(false);
  const [subError, setSubError] = useState<string | undefined>();
  const done = task.completed_at !== null;
  const overdue = !done && task.due_date !== null && task.due_date < today;
  const doneSubs = subtasks.filter((s) => s.completed_at !== null).length;

  async function submitSub(e: FormEvent) {
    e.preventDefault();
    const title = newSub.trim();
    if (!title) {
      setSubError('Alt görev başlığı gerekli.');
      return;
    }
    if (title.length > 200) {
      setSubError('Başlık en fazla 200 karakter olabilir.');
      return;
    }
    setSubError(undefined);
    setSubBusy(true);
    try {
      await onAddSubtask(title);
      setNewSub('');
    } catch {
      setSubError('Alt görev eklenemedi. Tekrar dene.');
    } finally {
      setSubBusy(false);
    }
  }

  return (
    <li className={done ? 'task task-done' : 'task'}>
      <div className="task-row">
        <label className="task-check">
          <input
            type="checkbox"
            checked={done}
            disabled={busy}
            onChange={onToggle}
            aria-label={done ? `"${task.title}" görevini tamamlanmadı olarak işaretle` : `"${task.title}" görevini tamamlandı olarak işaretle`}
          />
        </label>
        <div className="task-body">
          <button type="button" className="task-title" aria-expanded={expanded} onClick={onExpand}>{task.title}</button>
          <div className="task-meta">
            <span className={`badge badge-p${task.priority}`}>{PRIORITY_LABELS[task.priority] ?? task.priority}</span>
            {task.due_date && <span className={overdue ? 'badge badge-overdue' : 'badge'}>{overdue ? 'Gecikti: ' : 'Son: '}{formatDate(task.due_date)}</span>}
            {task.category && <span className="badge">{task.category}</span>}
            {goalName && <span className="badge">Hedef: {goalName}</span>}
            {projectName && <span className="badge">Proje: {projectName}</span>}
            {isRecurrence(task.recurrence_rule) && <span className="badge">{RECURRENCE_LABELS[task.recurrence_rule]}</span>}
            {subtasks.length > 0 && <span className="badge">{doneSubs}/{subtasks.length} alt görev</span>}
            {task.tags.map((tag) => <span key={tag} className="badge badge-tag">#{tag}</span>)}
          </div>
        </div>
        <div className="task-actions">
          <Button variant="secondary" onClick={onEdit} disabled={busy} aria-label={`"${task.title}" görevini düzenle`}>Düzenle</Button>
          <Button variant="secondary" onClick={onDelete} disabled={busy} aria-label={`"${task.title}" görevini sil`}>Sil</Button>
        </div>
      </div>
      {expanded && (
        <div className="task-detail">
          {task.description && <p className="task-desc">{task.description}</p>}
          {task.start_date && <p className="muted">Başlangıç: {formatDate(task.start_date)}</p>}
          {task.completed_at && <p className="muted">Tamamlandı: {new Date(task.completed_at).toLocaleString('tr-TR')}</p>}
          <h3 className="sub-heading">Alt görevler</h3>
          {subtasks.length === 0 && <p className="muted">Henüz alt görev yok.</p>}
          <ul className="subtasks">
            {subtasks.map((s) => (
              <li key={s.id} className={s.completed_at ? 'subtask subtask-done' : 'subtask'}>
                <label className="task-check">
                  <input type="checkbox" checked={s.completed_at !== null} onChange={() => onToggleSubtask(s)} aria-label={`"${s.title}" alt görevini işaretle`} />
                </label>
                <span className="subtask-title">{s.title}</span>
                <Button variant="ghost" onClick={() => onDeleteSubtask(s)} aria-label={`"${s.title}" alt görevini sil`}>Sil</Button>
              </li>
            ))}
          </ul>
          <form className="subtask-form" onSubmit={submitSub} noValidate>
            <input
              aria-label="Yeni alt görev"
              placeholder="Yeni alt görev"
              value={newSub}
              maxLength={200}
              onChange={(e) => setNewSub(e.target.value)}
              aria-invalid={subError ? true : undefined}
            />
            <Button type="submit" loading={subBusy}>Ekle</Button>
          </form>
          {subError && <p className="error" role="alert">{subError}</p>}
        </div>
      )}
    </li>
  );
}
