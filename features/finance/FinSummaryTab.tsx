import { useMemo, useState } from 'react';
import { RECURRENCE_LABELS, formatDate, isRecurrence } from '../../lib/dates';
import { formatMoney } from '../../lib/money';
import { Card } from '../../ui/Card';
import { IncomeExpenseChart, monthLabel } from './FinCharts';
import {
  budgetStatus, byCategory, expandTransactions, monthRange, monthlySeries, summarize, upcomingRecurring, yearReport,
} from './financeLogic';
import type { FinanceApi } from './useFinance';

function Shares({ items, currency, tone }: { items: { categoryId: string | null; name: string; cents: number; percent: number }[]; currency: string; tone: string }) {
  if (items.length === 0) return <p className="muted">Bu ay kayıt yok.</p>;
  return (
    <ul className="share-list">
      {items.map((s) => (
        <li key={s.categoryId ?? 'none'}>
          <div className="goal-head"><strong>{s.name}</strong><span>{formatMoney(s.cents, currency)} · %{s.percent}</span></div>
          <progress className={tone} max={100} value={s.percent} aria-label={`${s.name} payı`} />
        </li>
      ))}
    </ul>
  );
}

export function FinSummaryTab({ fin, month, currency, today }: { fin: FinanceApi; month: string; currency: string; today: string }) {
  const [view, setView] = useState<'month' | 'year'>('month');
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const { transactions, categories, budgets } = fin;

  const occs = useMemo(() => expandTransactions(transactions, ...monthRange(month), today), [transactions, month, today]);
  const totals = useMemo(() => summarize(occs, currency), [occs, currency]);
  const expenseShares = useMemo(() => byCategory(occs, 'expense', currency, categories), [occs, currency, categories]);
  const incomeShares = useMemo(() => byCategory(occs, 'income', currency, categories), [occs, currency, categories]);
  const budgetsStatus = useMemo(() => budgetStatus(budgets, occs, month, currency, categories), [budgets, occs, month, currency, categories]);
  const series = useMemo(() => monthlySeries(transactions, currency, month, 6, today), [transactions, currency, month, today]);
  const report = useMemo(() => yearReport(transactions, currency, year, today), [transactions, currency, year, today]);
  const upcoming = useMemo(() => upcomingRecurring(transactions.filter((t) => t.currency === currency), today, 30), [transactions, currency, today]);

  return (
    <>
      <div className="grid stat-grid">
        <div className="card stat"><span className="muted">Gelir</span><strong>{formatMoney(totals.incomeCents, currency)}</strong></div>
        <div className="card stat"><span className="muted">Gider</span><strong>{formatMoney(totals.expenseCents, currency)}</strong></div>
        <div className="card stat"><span className="muted">Net</span><strong className={totals.netCents < 0 ? 'neg' : ''}>{formatMoney(totals.netCents, currency)}</strong></div>
      </div>

      <div className="tabs" role="group" aria-label="Rapor görünümü">
        <button type="button" className="tab" aria-pressed={view === 'month'} onClick={() => setView('month')}>Aylık</button>
        <button type="button" className="tab" aria-pressed={view === 'year'} onClick={() => setView('year')}>Yıllık</button>
      </div>

      {view === 'month' ? (
        <>
          <Card title="Gider dağılımı"><Shares items={expenseShares} currency={currency} tone="tone-expense" /></Card>
          <Card title="Gelir dağılımı"><Shares items={incomeShares} currency={currency} tone="tone-income" /></Card>
          <Card title="Bütçe durumu">
            {budgetsStatus.length === 0 ? (
              <p className="muted">Bu ay için bütçe belirlenmedi. Bütçe sekmesinden ekleyebilirsin.</p>
            ) : (
              <ul className="share-list">
                {budgetsStatus.map((b) => (
                  <li key={b.budget.id}>
                    <div className="goal-head">
                      <strong>{b.label}</strong>
                      <span className={b.over ? 'neg' : ''}>{formatMoney(b.spentCents, currency)} / {formatMoney(b.budget.amountCents, currency)} (%{b.percent}){b.over ? ' · bütçe aşıldı' : ''}</span>
                    </div>
                    <progress className={b.over ? 'tone-expense' : ''} max={100} value={Math.min(100, b.percent)} aria-label={`${b.label} bütçe kullanımı`} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Son 6 ay">
            <IncomeExpenseChart points={series} currency={currency} />
            <p className="hint"><span className="legend legend-income" /> Gelir <span className="legend legend-expense" /> Gider</p>
          </Card>
        </>
      ) : (
        <Card title={`${year} yıllık rapor (${currency})`}>
          <div className="cal-nav" style={{ marginBottom: '.75rem' }}>
            <button type="button" className="btn btn-secondary" aria-label="Önceki yıl" onClick={() => setYear((y) => y - 1)}>‹</button>
            <button type="button" className="btn btn-secondary" aria-label="Sonraki yıl" onClick={() => setYear((y) => y + 1)}>›</button>
          </div>
          <IncomeExpenseChart points={report.months} currency={currency} />
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Ay</th><th scope="col">Gelir</th><th scope="col">Gider</th><th scope="col">Net</th></tr></thead>
              <tbody>
                {report.months.map((m) => (
                  <tr key={m.month}>
                    <th scope="row">{monthLabel(m.month)}</th>
                    <td>{formatMoney(m.incomeCents, currency)}</td>
                    <td>{formatMoney(m.expenseCents, currency)}</td>
                    <td className={m.netCents < 0 ? 'neg' : ''}>{formatMoney(m.netCents, currency)}</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">Toplam</th>
                  <td><strong>{formatMoney(report.total.incomeCents, currency)}</strong></td>
                  <td><strong>{formatMoney(report.total.expenseCents, currency)}</strong></td>
                  <td className={report.total.netCents < 0 ? 'neg' : ''}><strong>{formatMoney(report.total.netCents, currency)}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {upcoming.length > 0 && (
        <Card title="Yaklaşan tekrarlayan işlemler (30 gün)">
          <ul className="review-list">
            {upcoming.map((u) => (
              <li key={u.tx.id}>
                <strong>{formatDate(u.date)}</strong> · {u.tx.description ?? (u.tx.kind === 'income' ? 'Gelir' : 'Gider')} ·{' '}
                {formatMoney(u.tx.amountCents, u.tx.currency)}{isRecurrence(u.tx.recurrence_rule) ? ` · ${RECURRENCE_LABELS[u.tx.recurrence_rule]}` : ''}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <p className="muted cal-note">
        Tutarlar para birimine göre ayrı hesaplanır, kur dönüşümü yapılmaz. Tekrarlayan işlemler yalnızca bugüne kadar gerçekleşmiş sayılır.
      </p>
    </>
  );
}
