import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import * as repo from './financeRepository';
import type {
  Budget, BudgetInput, CategoryInput, Contribution, ContributionInput, FinCategory, GoalInput, SavingsGoal, Transaction, TransactionInput,
} from './types';

export function useFinance() {
  const { user } = useAuth();
  const userId = user?.id;
  const [categories, setCategories] = useState<FinCategory[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [c, t, b, g, k] = await Promise.all([
        repo.listCategories(), repo.listTransactions(), repo.listBudgets(), repo.listGoals(), repo.listContributions(),
      ]);
      setCategories(c);
      setTransactions(t);
      setBudgets(b);
      setGoals(g);
      setContributions(k);
    } catch (e) {
      setError(dataErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  function requireUser(): string {
    if (!userId) throw new Error('Oturum yok.');
    return userId;
  }

  const addCategories = useCallback(
    async (inputs: CategoryInput[]) => {
      const created = await repo.createCategories(requireUser(), inputs);
      setCategories((prev) => [...prev, ...created].sort((a, b) => a.name.localeCompare(b.name, 'tr')));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editCategory = useCallback(async (id: string, input: CategoryInput) => {
    const updated = await repo.updateCategory(id, input);
    setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
  }, []);

  const removeCategory = useCallback(async (id: string) => {
    await repo.deleteCategory(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setTransactions((prev) => prev.map((t) => (t.category_id === id ? { ...t, category_id: null } : t)));
    setBudgets((prev) => prev.filter((b) => b.category_id !== id));
  }, []);

  const addTransaction = useCallback(
    async (input: TransactionInput) => {
      const created = await repo.createTransaction(requireUser(), input);
      setTransactions((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editTransaction = useCallback(async (id: string, input: TransactionInput) => {
    const updated = await repo.updateTransaction(id, input);
    setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }, []);

  const stopRecurrence = useCallback(async (id: string, endDate: string) => {
    const updated = await repo.endRecurrence(id, endDate);
    setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }, []);

  const removeTransaction = useCallback(async (id: string) => {
    await repo.deleteTransaction(id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Aynı ay + kategori + para birimi için bütçe varsa günceller, yoksa ekler.
  const saveBudget = useCallback(
    async (input: BudgetInput) => {
      const existing = budgets.find((b) => b.category_id === input.category_id && b.month === input.month && b.currency === input.currency);
      if (existing) {
        const updated = await repo.updateBudget(existing.id, input);
        setBudgets((prev) => prev.map((b) => (b.id === existing.id ? updated : b)));
        return;
      }
      const created = await repo.createBudget(requireUser(), input);
      setBudgets((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, budgets],
  );

  const removeBudget = useCallback(async (id: string) => {
    await repo.deleteBudget(id);
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const addGoal = useCallback(
    async (input: GoalInput) => {
      const created = await repo.createGoal(requireUser(), input);
      setGoals((prev) => [...prev, created]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editGoal = useCallback(async (id: string, input: GoalInput) => {
    const updated = await repo.updateGoal(id, input);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
  }, []);

  const removeGoal = useCallback(async (id: string) => {
    await repo.deleteGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setContributions((prev) => prev.filter((c) => c.goal_id !== id));
  }, []);

  const addContribution = useCallback(
    async (input: ContributionInput) => {
      const created = await repo.createContribution(requireUser(), input);
      setContributions((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const removeContribution = useCallback(async (id: string) => {
    await repo.deleteContribution(id);
    setContributions((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return {
    categories, transactions, budgets, goals, contributions, loading, error, reload: load,
    addCategories, editCategory, removeCategory, addTransaction, editTransaction, stopRecurrence, removeTransaction,
    saveBudget, removeBudget, addGoal, editGoal, removeGoal, addContribution, removeContribution,
  };
}

export type FinanceApi = ReturnType<typeof useFinance>;
