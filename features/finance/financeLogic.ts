import { addDays, addMonths, daysBetween, isRecurrence } from '../../lib/dates';
import type { Recurrence } from '../../lib/dates';
import type { Budget, Contribution, FinCategory, SavingsGoal, Transaction, TxKind } from './types';

export interface Occurrence { key: string; tx: Transaction; date: string; recurring: boolean }

const minDate = (...ds: string[]) => ds.reduce((a, b) => (a < b ? a : b));
const MAX_OCC = 5000;

/** n'inci tekrar tarihi. Aylıkta her zaman ilk tarihe göre hesaplanır (31 Ocak -> 28 Şubat -> 31 Mart). */
export function occurrenceDate(origin: string, rule: Recurrence, n: number): string {
  if (rule === 'FREQ=DAILY') return addDays(origin, n);
  if (rule === 'FREQ=WEEKLY') return addDays(origin, 7 * n);
  return addMonths(origin, n);
}

/**
 * İşlemleri [from, to] aralığında açar. Tekrarlayan işlemler yalnızca bugüne (ve varsa bitiş tarihine) kadar gerçekleşmiş sayılır;
 * tekrarlar veritabanında saklanmaz. Tek seferlik işlemler girildiği tarihte sayılır.
 */
export function expandTransactions(txs: Transaction[], from: string, to: string, today: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const tx of txs) {
    const rule = tx.recurrence_rule;
    if (!isRecurrence(rule)) {
      if (tx.occurred_on >= from && tx.occurred_on <= to) out.push({ key: tx.id, tx, date: tx.occurred_on, recurring: false });
      continue;
    }
    const limit = minDate(to, today, tx.recurrence_end ?? to);
    if (tx.occurred_on > limit) continue;
    const diff = Math.max(0, daysBetween(tx.occurred_on, from));
    let n = rule === 'FREQ=DAILY' ? Math.max(0, diff - 1) : rule === 'FREQ=WEEKLY' ? Math.max(0, Math.floor(diff / 7) - 1) : Math.max(0, Math.floor(diff / 31) - 1);
    for (let i = 0; i < MAX_OCC; i++, n++) {
      const date = occurrenceDate(tx.occurred_on, rule, n);
      if (date > limit) break;
      if (date >= from) out.push({ key: `${tx.id}:${date}`, tx, date, recurring: true });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.tx.created_at.localeCompare(a.tx.created_at));
}

/** Bugünden sonraki ilk tekrar tarihi (seri bitmişse null). */
export function nextDue(tx: Transaction, today: string): string | null {
  const rule = tx.recurrence_rule;
  if (!isRecurrence(rule)) return null;
  const diff = Math.max(0, daysBetween(tx.occurred_on, today));
  let n = rule === 'FREQ=DAILY' ? Math.max(0, diff - 1) : rule === 'FREQ=WEEKLY' ? Math.max(0, Math.floor(diff / 7) - 1) : Math.max(0, Math.floor(diff / 31) - 1);
  for (let i = 0; i < MAX_OCC; i++, n++) {
    const date = occurrenceDate(tx.occurred_on, rule, n);
    if (date > today) return tx.recurrence_end && date > tx.recurrence_end ? null : date;
  }
  return null;
}

export function upcomingRecurring(txs: Transaction[], today: string, days: number): { tx: Transaction; date: string }[] {
  const horizon = addDays(today, days);
  const out: { tx: Transaction; date: string }[] = [];
  for (const tx of txs) {
    const date = nextDue(tx, today);
    if (date && date <= horizon) out.push({ tx, date });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export interface Totals { incomeCents: number; expenseCents: number; netCents: number }

export function summarize(occs: Occurrence[], currency: string): Totals {
  let income = 0;
  let expense = 0;
  for (const o of occs) {
    if (o.tx.currency !== currency) continue;
    if (o.tx.kind === 'income') income += o.tx.amountCents;
    else expense += o.tx.amountCents;
  }
  return { incomeCents: income, expenseCents: expense, netCents: income - expense };
}

export interface CategoryShare { categoryId: string | null; name: string; cents: number; percent: number }

export function byCategory(occs: Occurrence[], kind: TxKind, currency: string, categories: FinCategory[]): CategoryShare[] {
  const map = new Map<string | null, number>();
  let total = 0;
  for (const o of occs) {
    if (o.tx.currency !== currency || o.tx.kind !== kind) continue;
    map.set(o.tx.category_id, (map.get(o.tx.category_id) ?? 0) + o.tx.amountCents);
    total += o.tx.amountCents;
  }
  const out: CategoryShare[] = [];
  for (const [categoryId, cents] of map) {
    const name = categoryId === null ? 'Kategorisiz' : categories.find((c) => c.id === categoryId)?.name ?? 'Silinmiş kategori';
    out.push({ categoryId, name, cents, percent: total > 0 ? Math.round((cents / total) * 100) : 0 });
  }
  return out.sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name, 'tr'));
}

export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function monthRange(month: string): [string, string] {
  const start = monthStart(month);
  return [start, addDays(addMonths(start, 1), -1)];
}

export interface MonthPoint { month: string; incomeCents: number; expenseCents: number; netCents: number }

export function monthlySeries(txs: Transaction[], currency: string, endMonth: string, count: number, today: string): MonthPoint[] {
  const out: MonthPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const month = addMonths(monthStart(endMonth), -i);
    const [from, to] = monthRange(month);
    const t = summarize(expandTransactions(txs, from, to, today), currency);
    out.push({ month, incomeCents: t.incomeCents, expenseCents: t.expenseCents, netCents: t.netCents });
  }
  return out;
}

export function yearReport(txs: Transaction[], currency: string, year: number, today: string): { months: MonthPoint[]; total: Totals } {
  const months = monthlySeries(txs, currency, `${year}-12-01`, 12, today);
  const total = months.reduce<Totals>(
    (acc, m) => ({ incomeCents: acc.incomeCents + m.incomeCents, expenseCents: acc.expenseCents + m.expenseCents, netCents: acc.netCents + m.netCents }),
    { incomeCents: 0, expenseCents: 0, netCents: 0 },
  );
  return { months, total };
}

export interface BudgetStatus {
  budget: Budget;
  label: string;
  spentCents: number;
  remainingCents: number;
  percent: number;
  over: boolean;
}

export function budgetStatus(budgets: Budget[], monthOccs: Occurrence[], month: string, currency: string, categories: FinCategory[]): BudgetStatus[] {
  const m = monthStart(month);
  const out: BudgetStatus[] = [];
  for (const b of budgets) {
    if (b.month !== m || b.currency !== currency) continue;
    let spent = 0;
    for (const o of monthOccs) {
      if (o.tx.kind !== 'expense' || o.tx.currency !== currency) continue;
      if (b.category_id === null || o.tx.category_id === b.category_id) spent += o.tx.amountCents;
    }
    out.push({
      budget: b,
      label: b.category_id === null ? 'Genel (tüm giderler)' : categories.find((c) => c.id === b.category_id)?.name ?? 'Silinmiş kategori',
      spentCents: spent,
      remainingCents: b.amountCents - spent,
      percent: b.amountCents > 0 ? Math.round((spent / b.amountCents) * 100) : 0,
      over: spent > b.amountCents,
    });
  }
  return out.sort((a, b) => (a.budget.category_id === null ? -1 : b.budget.category_id === null ? 1 : a.label.localeCompare(b.label, 'tr')));
}

export interface SavingsProgress { savedCents: number; remainingCents: number; percent: number; done: boolean }

export function savingsProgress(goal: SavingsGoal, contributions: Contribution[]): SavingsProgress {
  let saved = 0;
  for (const c of contributions) if (c.goal_id === goal.id) saved += c.amountCents;
  return {
    savedCents: saved,
    remainingCents: Math.max(0, goal.targetCents - saved),
    percent: goal.targetCents > 0 ? Math.max(0, Math.round((saved / goal.targetCents) * 100)) : 0,
    done: saved >= goal.targetCents,
  };
}

export interface OccFilters { kind: '' | TxKind; categoryId: string; query: string; currency: string }

export function filterOccurrences(occs: Occurrence[], f: OccFilters): Occurrence[] {
  const q = f.query.trim().toLocaleLowerCase('tr');
  return occs.filter((o) => {
    if (f.currency && o.tx.currency !== f.currency) return false;
    if (f.kind && o.tx.kind !== f.kind) return false;
    if (f.categoryId === 'none' && o.tx.category_id !== null) return false;
    if (f.categoryId && f.categoryId !== 'none' && o.tx.category_id !== f.categoryId) return false;
    if (q && !(o.tx.description ?? '').toLocaleLowerCase('tr').includes(q)) return false;
    return true;
  });
}
