import { isRecurrence } from '../../lib/dates';
import { CURRENCIES, parseMoney } from '../../lib/money';
import type { BudgetInput, CategoryInput, ContributionInput, FinCategory, GoalInput, TransactionInput, TxKind } from './types';

const KINDS: TxKind[] = ['income', 'expense'];
const AMOUNT_ERR = 'Tutarı rakamlarla yaz (ör. 1234,50). Binlik ayracı kullanma.';

export interface TxFormValues {
  kind: string; amount: string; currency: string; categoryId: string; date: string; description: string; recurrence: string; recurrenceEnd: string;
}
export interface TxFormErrors { kind?: string; amount?: string; currency?: string; categoryId?: string; date?: string; description?: string; recurrence?: string; recurrenceEnd?: string }

export function validateTransactionForm(
  v: TxFormValues,
  categories: FinCategory[],
  allowedCurrencies: string[] = CURRENCIES,
): { errors: TxFormErrors; input: TransactionInput | null } {
  const errors: TxFormErrors = {};
  const kind = KINDS.find((k) => k === v.kind);
  const cents = parseMoney(v.amount);
  const description = v.description.trim();
  if (!kind) errors.kind = 'Gelir veya gider seç.';
  if (cents === null) errors.amount = AMOUNT_ERR;
  else if (cents <= 0) errors.amount = 'Tutar sıfırdan büyük olmalı.';
  if (!allowedCurrencies.includes(v.currency)) errors.currency = 'Geçersiz para birimi.';
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (description.length > 200) errors.description = 'Açıklama en fazla 200 karakter olabilir.';
  if (v.categoryId) {
    const cat = categories.find((c) => c.id === v.categoryId);
    if (!cat) errors.categoryId = 'Kategori bulunamadı.';
    else if (kind && cat.kind !== kind) errors.categoryId = 'Kategori, seçilen türle (gelir/gider) uyuşmuyor.';
  }
  if (v.recurrence && !isRecurrence(v.recurrence)) errors.recurrence = 'Geçersiz tekrar seçimi.';
  if (v.recurrenceEnd) {
    if (!v.recurrence) errors.recurrenceEnd = 'Bitiş tarihi yalnızca tekrarlayan işlemlerde kullanılır.';
    else if (v.date && v.recurrenceEnd < v.date) errors.recurrenceEnd = 'Bitiş tarihi, işlem tarihinden önce olamaz.';
  }
  if (Object.keys(errors).length > 0 || !kind || cents === null) return { errors, input: null };
  return {
    errors,
    input: {
      category_id: v.categoryId || null,
      kind,
      amountCents: cents,
      currency: v.currency,
      occurred_on: v.date,
      description: description || null,
      recurrence_rule: v.recurrence || null,
      recurrence_end: v.recurrence && v.recurrenceEnd ? v.recurrenceEnd : null,
    },
  };
}

export interface BudgetFormValues { categoryId: string; amount: string; currency: string }
export interface BudgetFormErrors { categoryId?: string; amount?: string; currency?: string }

export function validateBudgetForm(v: BudgetFormValues, month: string, expenseCategories: FinCategory[]): { errors: BudgetFormErrors; input: BudgetInput | null } {
  const errors: BudgetFormErrors = {};
  const cents = parseMoney(v.amount);
  if (cents === null) errors.amount = AMOUNT_ERR;
  else if (cents <= 0) errors.amount = 'Bütçe sıfırdan büyük olmalı.';
  if (!CURRENCIES.includes(v.currency)) errors.currency = 'Geçersiz para birimi.';
  if (v.categoryId && !expenseCategories.some((c) => c.id === v.categoryId)) errors.categoryId = 'Gider kategorisi seç.';
  if (Object.keys(errors).length > 0 || cents === null) return { errors, input: null };
  return { errors, input: { category_id: v.categoryId || null, month, amountCents: cents, currency: v.currency } };
}

export interface GoalFormValues { name: string; target: string; currency: string; targetDate: string }
export interface GoalFormErrors { name?: string; target?: string; currency?: string }

export function validateGoalForm(v: GoalFormValues): { errors: GoalFormErrors; input: GoalInput | null } {
  const errors: GoalFormErrors = {};
  const name = v.name.trim();
  const cents = parseMoney(v.target);
  if (!name) errors.name = 'Hedef adı gerekli.';
  else if (name.length > 120) errors.name = 'Hedef adı en fazla 120 karakter olabilir.';
  if (cents === null) errors.target = AMOUNT_ERR;
  else if (cents <= 0) errors.target = 'Hedef tutar sıfırdan büyük olmalı.';
  if (!CURRENCIES.includes(v.currency)) errors.currency = 'Geçersiz para birimi.';
  if (Object.keys(errors).length > 0 || cents === null) return { errors, input: null };
  return { errors, input: { name, targetCents: cents, currency: v.currency, target_date: v.targetDate || null } };
}

export interface ContributionFormValues { amount: string; date: string; note: string }
export interface ContributionFormErrors { amount?: string; date?: string; note?: string }

export function validateContributionForm(v: ContributionFormValues, goalId: string): { errors: ContributionFormErrors; input: ContributionInput | null } {
  const errors: ContributionFormErrors = {};
  const cents = parseMoney(v.amount, { allowNegative: true });
  const note = v.note.trim();
  if (cents === null) errors.amount = 'Tutarı rakamlarla yaz (ör. 500 veya -200 çekim için).';
  else if (cents === 0) errors.amount = 'Tutar sıfır olamaz.';
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (note.length > 200) errors.note = 'Not en fazla 200 karakter olabilir.';
  if (Object.keys(errors).length > 0 || cents === null) return { errors, input: null };
  return { errors, input: { goal_id: goalId, amountCents: cents, contributed_on: v.date, note: note || null } };
}

export interface CategoryFormValues { name: string; kind: string }
export interface CategoryFormErrors { name?: string; kind?: string }

export function validateCategoryForm(v: CategoryFormValues): { errors: CategoryFormErrors; input: CategoryInput | null } {
  const errors: CategoryFormErrors = {};
  const name = v.name.trim();
  const kind = KINDS.find((k) => k === v.kind);
  if (!name) errors.name = 'Kategori adı gerekli.';
  else if (name.length > 80) errors.name = 'Kategori adı en fazla 80 karakter olabilir.';
  if (!kind) errors.kind = 'Gelir veya gider seç.';
  if (Object.keys(errors).length > 0 || !kind) return { errors, input: null };
  return { errors, input: { name, kind } };
}
