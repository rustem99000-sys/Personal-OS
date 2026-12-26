import { useMemo, useState } from 'react';
import { daysBetween, formatDate } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { formatMoney } from '../../lib/money';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/Toast';
import { ContributionForm, GoalForm } from './FinanceForms';
import { savingsProgress } from './financeLogic';
import type { ContributionInput, GoalInput, SavingsGoal } from './types';
import type { FinanceApi } from './useFinance';

export function SavingsTab({ fin, today, currency }: { fin: FinanceApi; today: string; currency: string }) {
  const toast = useToast();
  const { goals, contributions } = fin;
  const [goalForm, setGoalForm] = useState<SavingsGoal | 'new' | null>(null);
  const [contribFor, setContribFor] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const byGoal = useMemo(() => {
    const map = new Map<string, typeof contributions>();
    for (const c of contributions) {
      const list = map.get(c.goal_id);
      if (list) list.push(c);
      else map.set(c.goal_id, [c]);
    }
    return map;
  }, [contributions]);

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
      await fin.addGoal(input);
      toast.push('success', 'Hedef eklendi.');
    } else if (goalForm) {
      await fin.editGoal(goalForm.id, input);
      toast.push('success', 'Hedef güncellendi.');
    }
    setGoalForm(null);
  }

  async function saveContribution(input: ContributionInput) {
    await fin.addContribution(input);
    toast.push('success', input.amountCents < 0 ? 'Çekim kaydedildi.' : 'Birikim eklendi.');
    setContribFor(null);
  }

  function removeGoal(g: SavingsGoal) {
    const n = byGoal.get(g.id)?.length ?? 0;
    if (!window.confirm(`"${g.name}" hedefi ve ${n} birikim kaydı kalıcı olarak silinecek. Devam edilsin mi?`)) return;
    void guarded(g.id, async () => {
      await fin.removeGoal(g.id);
      toast.push('success', 'Hedef silindi.');
    }, 'Hedef silinemedi.');
  }

  return (
    <>
      <div className="page-head">
        <h2>Birikim hedefleri</h2>
        <Button onClick={() => setGoalForm('new')}>Yeni hedef</Button>
      </div>

      {goalForm && (
        <Card title={goalForm === 'new' ? 'Yeni birikim hedefi' : 'Hedefi düzenle'}>
          <GoalForm key={goalForm === 'new' ? 'new' : goalForm.id} initial={goalForm === 'new' ? undefined : goalForm} defaultCurrency={currency} onSubmit={saveGoal} onCancel={() => setGoalForm(null)} />
        </Card>
      )}

      {goals.length === 0 ? (
        <Card><EmptyState title="Henüz birikim hedefi yok" description="Bir hedef belirle, düzenli olarak katkı ekleyerek ilerlemeni takip et." /></Card>
      ) : (
        <ul className="share-list">
          {goals.map((g) => {
            const list = byGoal.get(g.id) ?? [];
            const p = savingsProgress(g, list);
            const daysLeft = g.target_date ? daysBetween(today, g.target_date) : null;
            const monthsLeft = daysLeft !== null && daysLeft > 0 ? Math.max(1, Math.ceil(daysLeft / 30)) : null;
            const perMonth = monthsLeft !== null && p.remainingCents > 0 ? Math.ceil(p.remainingCents / monthsLeft) : null;
            const shown = showAll === g.id ? list : list.slice(0, 5);
            return (
              <li key={g.id} className="card">
                <div className="goal-head">
                  <strong>{g.name}</strong>
                  <span>{p.done ? 'Hedefe ulaşıldı 🎉' : `%${p.percent}`}</span>
                </div>
                <progress className={p.done ? 'tone-income' : ''} max={100} value={Math.min(100, p.percent)} aria-label={`${g.name} ilerlemesi`} />
                <p>
                  Biriken <strong>{formatMoney(p.savedCents, g.currency)}</strong> / Hedef <strong>{formatMoney(g.targetCents, g.currency)}</strong>
                  {!p.done && <> · Kalan {formatMoney(p.remainingCents, g.currency)}</>}
                </p>
                {g.target_date && (
                  <p className="muted">
                    Hedef tarih: {formatDate(g.target_date)}
                    {daysLeft !== null && daysLeft < 0 && !p.done ? ' · tarih geçti' : ''}
                    {daysLeft !== null && daysLeft >= 0 ? ` · ${daysLeft} gün kaldı` : ''}
                    {perMonth !== null ? ` · hedefe yetişmek için yaklaşık ayda ${formatMoney(perMonth, g.currency)}` : ''}
                  </p>
                )}
                <div className="task-actions">
                  <Button onClick={() => setContribFor(contribFor === g.id ? null : g.id)}>Birikim ekle / çek</Button>
                  <Button variant="secondary" onClick={() => setGoalForm(g)} disabled={busyId === g.id}>Düzenle</Button>
                  <Button variant="secondary" onClick={() => removeGoal(g)} disabled={busyId === g.id}>Sil</Button>
                </div>
                {contribFor === g.id && (
                  <div className="habit-detail">
                    <ContributionForm goalId={g.id} defaultDate={today} onSubmit={saveContribution} onCancel={() => setContribFor(null)} />
                  </div>
                )}
                {list.length > 0 && (
                  <ul className="topic-list">
                    {shown.map((c) => (
                      <li key={c.id} className="topic">
                        <div className="topic-main">
                          <strong className={c.amountCents < 0 ? 'neg' : 'pos'}>{c.amountCents < 0 ? '−' : '+'}{formatMoney(Math.abs(c.amountCents), g.currency)}</strong>{' '}
                          <span className="muted">{formatDate(c.contributed_on)}{c.note ? ` · ${c.note}` : ''}</span>
                        </div>
                        <Button
                          variant="ghost"
                          disabled={busyId === c.id}
                          aria-label="Bu birikim kaydını sil"
                          onClick={() => {
                            if (!window.confirm('Bu birikim kaydı silinecek. Devam edilsin mi?')) return;
                            void guarded(c.id, () => fin.removeContribution(c.id), 'Kayıt silinemedi.');
                          }}
                        >
                          Sil
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                {list.length > 5 && (
                  <Button variant="ghost" onClick={() => setShowAll(showAll === g.id ? null : g.id)}>{showAll === g.id ? 'Daha az göster' : `Tümünü göster (${list.length})`}</Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
