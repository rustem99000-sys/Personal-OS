import { useMemo, useState } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { formatMoney } from '../../lib/money';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/Toast';
import { BudgetForm } from './FinanceForms';
import { budgetStatus, expandTransactions, monthRange } from './financeLogic';
import type { Budget, BudgetInput } from './types';
import type { FinanceApi } from './useFinance';

export function BudgetTab({ fin, month, currency, today }: { fin: FinanceApi; month: string; currency: string; today: string }) {
  const toast = useToast();
  const [form, setForm] = useState<Budget | 'new' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const expenseCategories = useMemo(() => fin.categories.filter((c) => c.kind === 'expense'), [fin.categories]);
  const occs = useMemo(() => expandTransactions(fin.transactions, ...monthRange(month), today), [fin.transactions, month, today]);
  const status = useMemo(() => budgetStatus(fin.budgets, occs, month, currency, fin.categories), [fin.budgets, occs, month, currency, fin.categories]);

  async function save(input: BudgetInput) {
    await fin.saveBudget(input);
    toast.push('success', 'Bütçe kaydedildi.');
    setForm(null);
  }

  async function remove(b: Budget) {
    if (!window.confirm('Bu bütçe silinecek. Devam edilsin mi?')) return;
    setBusyId(b.id);
    try {
      await fin.removeBudget(b.id);
      toast.push('success', 'Bütçe silindi.');
    } catch (err) {
      toast.push('error', `Bütçe silinemedi. ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>Bütçe ({currency})</h2>
        <Button onClick={() => setForm('new')}>Bütçe ekle</Button>
      </div>

      {form && (
        <Card title={form === 'new' ? 'Yeni bütçe' : 'Bütçeyi düzenle'}>
          <BudgetForm
            key={form === 'new' ? 'new' : form.id}
            month={month}
            currency={currency}
            expenseCategories={expenseCategories}
            initial={form === 'new' ? undefined : form}
            onSubmit={save}
            onCancel={() => setForm(null)}
          />
        </Card>
      )}

      {status.length === 0 ? (
        <Card><EmptyState title="Bu ay için bütçe yok" description="Genel bir aylık bütçe veya kategori bazlı bütçeler belirleyebilirsin." /></Card>
      ) : (
        <ul className="share-list">
          {status.map((b) => (
            <li key={b.budget.id} className="card">
              <div className="goal-head">
                <strong>{b.label}</strong>
                <span className={b.over ? 'neg' : ''}>%{b.percent}{b.over ? ' · aşıldı' : ''}</span>
              </div>
              <progress className={b.over ? 'tone-expense' : ''} max={100} value={Math.min(100, b.percent)} aria-label={`${b.label} bütçe kullanımı`} />
              <p className="muted">
                Harcanan {formatMoney(b.spentCents, currency)} / Bütçe {formatMoney(b.budget.amountCents, currency)} ·{' '}
                {b.remainingCents >= 0 ? `Kalan ${formatMoney(b.remainingCents, currency)}` : `Aşım ${formatMoney(-b.remainingCents, currency)}`}
              </p>
              <div className="task-actions">
                <Button variant="secondary" onClick={() => setForm(b.budget)} disabled={busyId === b.budget.id}>Düzenle</Button>
                <Button variant="secondary" onClick={() => void remove(b.budget)} disabled={busyId === b.budget.id}>Sil</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
