import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, todayISO } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { safeTimeZone } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { SelectField } from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';
import { useToast } from '../../ui/Toast';
import { useProfile } from '../profile/useProfile';
import { GoalForm, ProjectForm } from './GoalForms';
import { descendantIds, flattenGoals, goalProgress, goalState, projectProgress } from './goalLogic';
import { HORIZON_LABELS, PROJECT_PRIORITY_LABELS, STATUS_LABELS } from './types';
import type { Goal, GoalHorizon, GoalInput, Project, ProjectInput, ProjectStatus } from './types';
import { useGoals } from './useGoals';

type Tab = 'goals' | 'projects';

export default function GoalsPage() {
  const { profile } = useProfile();
  const today = todayISO(safeTimeZone(profile?.timezone));
  const toast = useToast();
  const data = useGoals();
  const { projects, goals, tasks } = data;
  const [tab, setTab] = useState<Tab>('goals');
  const [goalForm, setGoalForm] = useState<Goal | 'new' | null>(null);
  const [projectForm, setProjectForm] = useState<Project | 'new' | null>(null);
  const [horizon, setHorizon] = useState<'' | GoalHorizon>('');
  const [showDone, setShowDone] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'' | ProjectStatus>('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const nodes = useMemo(() => flattenGoals(goals.filter((g) => (!horizon || g.horizon === horizon) && (showDone || g.completed_at === null))), [goals, horizon, showDone]);
  const shownProjects = useMemo(() => projects.filter((p) => !statusFilter || p.status === statusFilter), [projects, statusFilter]);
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

  async function saveGoal(input: GoalInput) {
    if (goalForm === 'new') {
      await data.addGoal(input);
      toast.push('success', 'Hedef eklendi.');
    } else if (goalForm) {
      await data.editGoal(goalForm.id, input);
      toast.push('success', 'Hedef güncellendi.');
    }
    setGoalForm(null);
  }

  async function saveProject(input: ProjectInput) {
    if (projectForm === 'new') {
      await data.addProject(input);
      toast.push('success', 'Proje eklendi.');
    } else if (projectForm) {
      await data.editProject(projectForm.id, input);
      toast.push('success', 'Proje güncellendi.');
    }
    setProjectForm(null);
  }

  function removeGoal(g: Goal) {
    const sub = descendantIds(goals, g.id).size;
    const linked = tasks.filter((t) => t.goal_id === g.id).length;
    const msg = `"${g.title}" hedefi${sub > 0 ? ` ve ${sub} alt hedefi` : ''} kalıcı olarak silinecek. ${linked} görevin hedef bağlantısı kalkacak (görevler silinmez). Devam edilsin mi?`;
    if (!window.confirm(msg)) return;
    void guarded(g.id, async () => {
      await data.removeGoal(g.id);
      toast.push('success', 'Hedef silindi.');
    }, 'Hedef silinemedi.');
  }

  function removeProject(p: Project) {
    const linked = tasks.filter((t) => t.project_id === p.id).length;
    if (!window.confirm(`"${p.name}" projesi silinecek. ${linked} görev ve bağlı hedefler silinmez, projeden bağlantıları kalkar. Devam edilsin mi?`)) return;
    void guarded(p.id, async () => {
      await data.removeProject(p.id);
      toast.push('success', 'Proje silindi.');
    }, 'Proje silinemedi.');
  }

  return (
    <>
      <div className="page-head">
        <h1>Hedefler ve projeler</h1>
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
            <button type="button" className="tab" aria-pressed={tab === 'goals'} onClick={() => setTab('goals')}>Hedefler</button>
            <button type="button" className="tab" aria-pressed={tab === 'projects'} onClick={() => setTab('projects')}>Projeler</button>
          </div>

          {tab === 'goals' && (
            <>
              <div className="page-head">
                <h2>Hedefler</h2>
                <Button onClick={() => setGoalForm('new')}>Yeni hedef</Button>
              </div>
              {goalForm && (
                <Card title={goalForm === 'new' ? 'Yeni hedef' : 'Hedefi düzenle'}>
                  <GoalForm key={goalForm === 'new' ? 'new' : goalForm.id} initial={goalForm === 'new' ? undefined : goalForm} goals={goals} projects={projects} onSubmit={saveGoal} onCancel={() => setGoalForm(null)} />
                </Card>
              )}
              {goals.length === 0 ? (
                <Card><EmptyState title="Henüz hedef yok" description="Kısa veya uzun vadeli bir hedef ekle. Görevlerini hedeflere bağlayarak ilerlemeyi otomatik takip edebilirsin." action={<Button onClick={() => setGoalForm('new')}>Yeni hedef</Button>} /></Card>
              ) : (
                <>
                  <div className="filters">
                    <SelectField label="Vade" value={horizon} onChange={(e) => setHorizon(e.target.value as '' | GoalHorizon)}>
                      <option value="">Tümü</option>
                      {Object.entries(HORIZON_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </SelectField>
                  </div>
                  <label className="radio"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Tamamlananları göster</label>
                  {nodes.length === 0 ? (
                    <Card><EmptyState title="Gösterilecek hedef yok" description="Filtreleri değiştirmeyi dene." /></Card>
                  ) : (
                    <ul className="share-list">
                      {nodes.map(({ goal: g, depth }) => {
                        const pr = goalProgress(g, goals, tasks);
                        const st = goalState(g, today);
                        const proj = projectName(g.project_id);
                        return (
                          <li key={g.id} className="card" style={{ marginLeft: `${Math.min(depth, 4) * 1.25}rem` }}>
                            <div className="goal-head">
                              <strong className={st === 'completed' ? 'subtask-done' : ''}>{g.title}</strong>
                              <span className={st === 'overdue' ? 'neg' : ''}>%{pr.percent}{st === 'overdue' ? ' · süresi geçti' : ''}</span>
                            </div>
                            <progress max={100} value={pr.percent} aria-label={`${g.title} ilerlemesi`} />
                            <div className="task-meta">
                              <span className="badge">{HORIZON_LABELS[g.horizon]}</span>
                              {g.category && <span className="badge">{g.category}</span>}
                              {proj && <span className="badge">Proje: {proj}</span>}
                              {g.end_date && <span className="badge">Bitiş {formatDate(g.end_date)}</span>}
                              <span className="badge">{pr.mode === 'auto' ? `Otomatik · ${pr.done}/${pr.total}` : pr.mode === 'completed' ? 'Tamamlandı' : 'Elle girilen'}</span>
                            </div>
                            <div className="task-actions">
                              <Button variant="secondary" disabled={busyId === g.id} onClick={() => void guarded(g.id, () => data.toggleGoal(g.id, g.completed_at === null), 'Durum güncellenemedi.')}>
                                {g.completed_at ? 'Geri aç' : 'Tamamlandı'}
                              </Button>
                              <Button variant="secondary" disabled={busyId === g.id} onClick={() => setGoalForm(g)}>Düzenle</Button>
                              <Button variant="secondary" disabled={busyId === g.id} onClick={() => removeGoal(g)}>Sil</Button>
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

          {tab === 'projects' && (
            <>
              <div className="page-head">
                <h2>Projeler</h2>
                <Button onClick={() => setProjectForm('new')}>Yeni proje</Button>
              </div>
              {projectForm && (
                <Card title={projectForm === 'new' ? 'Yeni proje' : 'Projeyi düzenle'}>
                  <ProjectForm key={projectForm === 'new' ? 'new' : projectForm.id} initial={projectForm === 'new' ? undefined : projectForm} onSubmit={saveProject} onCancel={() => setProjectForm(null)} />
                </Card>
              )}
              {projects.length === 0 ? (
                <Card><EmptyState title="Henüz proje yok" description="Bir proje oluştur, görevlerini ve hedeflerini ona bağla." action={<Button onClick={() => setProjectForm('new')}>Yeni proje</Button>} /></Card>
              ) : (
                <>
                  <div className="filters">
                    <SelectField label="Durum" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as '' | ProjectStatus)}>
                      <option value="">Tümü</option>
                      {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </SelectField>
                  </div>
                  <ul className="share-list">
                    {shownProjects.map((p) => {
                      const pr = projectProgress(p, tasks);
                      const goalCount = goals.filter((g) => g.project_id === p.id).length;
                      const open = tasks.filter((t) => t.project_id === p.id && t.completed_at === null).slice(0, 5);
                      return (
                        <li key={p.id} className="card">
                          <div className="goal-head">
                            <strong>{p.name}</strong>
                            <span>{pr.percent === null ? 'Görev yok' : `%${pr.percent} (${pr.done}/${pr.total} görev)`}</span>
                          </div>
                          {pr.percent !== null && <progress max={100} value={pr.percent} aria-label={`${p.name} ilerlemesi`} />}
                          <div className="task-meta">
                            <span className="badge">{STATUS_LABELS[p.status]}</span>
                            <span className="badge">{PROJECT_PRIORITY_LABELS[p.priority]}</span>
                            {p.start_date && <span className="badge">Başlangıç {formatDate(p.start_date)}</span>}
                            {p.end_date && <span className="badge">Bitiş {formatDate(p.end_date)}</span>}
                            {goalCount > 0 && <span className="badge">{goalCount} hedef</span>}
                            {p.completed_at && <span className="badge">Tamamlanma: {formatDate(p.completed_at.slice(0, 10))}</span>}
                          </div>
                          {p.description && <p className="task-desc">{p.description}</p>}
                          {p.notes && <p className="task-desc muted">{p.notes}</p>}
                          {open.length > 0 && (
                            <p className="muted">Açık görevler: {open.map((t) => t.title).join(' · ')} <Link to="/gorevler">Görevlere git</Link></p>
                          )}
                          <div className="task-actions">
                            <Button variant="secondary" disabled={busyId === p.id} onClick={() => setProjectForm(p)}>Düzenle</Button>
                            <Button variant="secondary" disabled={busyId === p.id} onClick={() => removeProject(p)}>Sil</Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
