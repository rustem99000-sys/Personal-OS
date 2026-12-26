export type TxKind = 'income' | 'expense';

export interface FinCategory { id: string; user_id: string; name: string; kind: TxKind }

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string | null;
  kind: TxKind;
  amountCents: number;
  currency: string;
  occurred_on: string;
  description: string | null;
  recurrence_rule: string | null;
  recurrence_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionInput {
  category_id: string | null;
  kind: TxKind;
  amountCents: number;
  currency: string;
  occurred_on: string;
  description: string | null;
  recurrence_rule: string | null;
  recurrence_end: string | null;
}

export interface Budget { id: string; user_id: string; category_id: string | null; month: string; amountCents: number; currency: string }
export interface BudgetInput { category_id: string | null; month: string; amountCents: number; currency: string }

export interface SavingsGoal { id: string; user_id: string; name: string; targetCents: number; currency: string; target_date: string | null }
export interface GoalInput { name: string; targetCents: number; currency: string; target_date: string | null }

export interface Contribution { id: string; goal_id: string; user_id: string; amountCents: number; contributed_on: string; note: string | null }
export interface ContributionInput { goal_id: string; amountCents: number; contributed_on: string; note: string | null }

export interface CategoryInput { name: string; kind: TxKind }

export const KIND_LABELS: Record<TxKind, string> = { income: 'Gelir', expense: 'Gider' };

export const DEFAULT_CATEGORIES: CategoryInput[] = [
  { name: 'Maaş', kind: 'income' },
  { name: 'Ek gelir', kind: 'income' },
  { name: 'Diğer', kind: 'income' },
  { name: 'Market', kind: 'expense' },
  { name: 'Kira', kind: 'expense' },
  { name: 'Faturalar', kind: 'expense' },
  { name: 'Ulaşım', kind: 'expense' },
  { name: 'Yemek', kind: 'expense' },
  { name: 'Eğlence', kind: 'expense' },
  { name: 'Sağlık', kind: 'expense' },
  { name: 'Eğitim', kind: 'expense' },
  { name: 'Diğer', kind: 'expense' },
];
