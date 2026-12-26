import { fetchAllPages } from '../../lib/paging';
import { fromCents, toCents } from '../../lib/money';
import { supabase } from '../../lib/supabase';
import type {
  Budget, BudgetInput, CategoryInput, Contribution, ContributionInput, FinCategory, GoalInput, SavingsGoal, Transaction, TransactionInput,
} from './types';

const CAT = 'id, user_id, name, kind';
const TX = 'id, user_id, category_id, kind, amount, currency, occurred_on, description, recurrence_rule, recurrence_end, created_at, updated_at';
const BUDGET = 'id, user_id, category_id, month, amount, currency';
const GOAL = 'id, user_id, name, target_amount, currency, target_date';
const CONTRIB = 'id, goal_id, user_id, amount, contributed_on, note';

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapTx = (r: any): Transaction => ({ ...r, amountCents: toCents(r.amount) });
const mapBudget = (r: any): Budget => ({ id: r.id, user_id: r.user_id, category_id: r.category_id, month: r.month, currency: r.currency, amountCents: toCents(r.amount) });
const mapGoal = (r: any): SavingsGoal => ({ id: r.id, user_id: r.user_id, name: r.name, currency: r.currency, target_date: r.target_date, targetCents: toCents(r.target_amount) });
const mapContrib = (r: any): Contribution => ({ id: r.id, goal_id: r.goal_id, user_id: r.user_id, contributed_on: r.contributed_on, note: r.note, amountCents: toCents(r.amount) });
/* eslint-enable @typescript-eslint/no-explicit-any */

const txPayload = (i: TransactionInput) => ({
  category_id: i.category_id, kind: i.kind, amount: fromCents(i.amountCents), currency: i.currency, occurred_on: i.occurred_on,
  description: i.description, recurrence_rule: i.recurrence_rule, recurrence_end: i.recurrence_end,
});

export async function listCategories(): Promise<FinCategory[]> {
  return fetchAllPages<FinCategory>((from, to) =>
    supabase.from('finance_categories').select(CAT).order('name', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createCategories(userId: string, inputs: CategoryInput[]): Promise<FinCategory[]> {
  const { data, error } = await supabase.from('finance_categories').insert(inputs.map((i) => ({ ...i, user_id: userId }))).select(CAT);
  if (error) throw error;
  return (data ?? []) as FinCategory[];
}

export async function updateCategory(id: string, input: CategoryInput): Promise<FinCategory> {
  const { data, error } = await supabase.from('finance_categories').update(input).eq('id', id).select(CAT).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Kategori bulunamadı.');
  return data as FinCategory;
}

export async function deleteCategory(id: string): Promise<void> {
  const { data, error } = await supabase.from('finance_categories').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Kategori bulunamadı.');
}

export async function listTransactions(): Promise<Transaction[]> {
  const rows = await fetchAllPages<unknown>((from, to) =>
    supabase.from('transactions').select(TX).order('occurred_on', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
  return rows.map(mapTx);
}

export async function createTransaction(userId: string, input: TransactionInput): Promise<Transaction> {
  const { data, error } = await supabase.from('transactions').insert({ ...txPayload(input), user_id: userId }).select(TX).single();
  if (error) throw error;
  return mapTx(data);
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const { data, error } = await supabase.from('transactions').update(txPayload(input)).eq('id', id).select(TX).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('İşlem bulunamadı.');
  return mapTx(data);
}

export async function endRecurrence(id: string, endDate: string): Promise<Transaction> {
  const { data, error } = await supabase.from('transactions').update({ recurrence_end: endDate }).eq('id', id).select(TX).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('İşlem bulunamadı.');
  return mapTx(data);
}

export async function deleteTransaction(id: string): Promise<void> {
  const { data, error } = await supabase.from('transactions').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('İşlem bulunamadı.');
}

export async function listBudgets(): Promise<Budget[]> {
  const rows = await fetchAllPages<unknown>((from, to) =>
    supabase.from('budgets').select(BUDGET).order('month', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
  return rows.map(mapBudget);
}

const budgetPayload = (i: BudgetInput) => ({ category_id: i.category_id, month: i.month, amount: fromCents(i.amountCents), currency: i.currency });

export async function createBudget(userId: string, input: BudgetInput): Promise<Budget> {
  const { data, error } = await supabase.from('budgets').insert({ ...budgetPayload(input), user_id: userId }).select(BUDGET).single();
  if (error) throw error;
  return mapBudget(data);
}

export async function updateBudget(id: string, input: BudgetInput): Promise<Budget> {
  const { data, error } = await supabase.from('budgets').update(budgetPayload(input)).eq('id', id).select(BUDGET).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Bütçe bulunamadı.');
  return mapBudget(data);
}

export async function deleteBudget(id: string): Promise<void> {
  const { data, error } = await supabase.from('budgets').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Bütçe bulunamadı.');
}

export async function listGoals(): Promise<SavingsGoal[]> {
  const rows = await fetchAllPages<unknown>((from, to) =>
    supabase.from('savings_goals').select(GOAL).order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
  return rows.map(mapGoal);
}

const goalPayload = (i: GoalInput) => ({ name: i.name, target_amount: fromCents(i.targetCents), currency: i.currency, target_date: i.target_date });

export async function createGoal(userId: string, input: GoalInput): Promise<SavingsGoal> {
  const { data, error } = await supabase.from('savings_goals').insert({ ...goalPayload(input), user_id: userId }).select(GOAL).single();
  if (error) throw error;
  return mapGoal(data);
}

export async function updateGoal(id: string, input: GoalInput): Promise<SavingsGoal> {
  const { data, error } = await supabase.from('savings_goals').update(goalPayload(input)).eq('id', id).select(GOAL).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Hedef bulunamadı.');
  return mapGoal(data);
}

export async function deleteGoal(id: string): Promise<void> {
  const { data, error } = await supabase.from('savings_goals').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Hedef bulunamadı.');
}

export async function listContributions(): Promise<Contribution[]> {
  const rows = await fetchAllPages<unknown>((from, to) =>
    supabase.from('savings_contributions').select(CONTRIB).order('contributed_on', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
  return rows.map(mapContrib);
}

export async function createContribution(userId: string, input: ContributionInput): Promise<Contribution> {
  const { data, error } = await supabase
    .from('savings_contributions')
    .insert({ goal_id: input.goal_id, amount: fromCents(input.amountCents), contributed_on: input.contributed_on, note: input.note, user_id: userId })
    .select(CONTRIB)
    .single();
  if (error) throw error;
  return mapContrib(data);
}

export async function deleteContribution(id: string): Promise<void> {
  const { data, error } = await supabase.from('savings_contributions').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Katkı kaydı bulunamadı.');
}
