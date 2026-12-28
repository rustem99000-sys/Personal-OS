import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import * as repo from './chessRepository';
import type { ChessGame, ChessGoal, ChessGoalInput, GameInput, Opening, OpeningInput } from './types';

export function useChess() {
  const { user } = useAuth();
  const userId = user?.id;
  const [games, setGames] = useState<ChessGame[]>([]);
  const [goals, setGoals] = useState<ChessGoal[]>([]);
  const [openings, setOpenings] = useState<Opening[]>([]);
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
      const [g, go, o] = await Promise.all([repo.listGames(), repo.listGoals(), repo.listOpenings()]);
      setGames(g);
      setGoals(go);
      setOpenings(o);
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

  const sortGames = (list: ChessGame[]) => [...list].sort((a, b) => b.played_on.localeCompare(a.played_on) || b.created_at.localeCompare(a.created_at));

  const addGame = useCallback(
    async (input: GameInput) => {
      const created = await repo.createGame(requireUser(), input);
      setGames((prev) => sortGames([created, ...prev]));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editGame = useCallback(async (id: string, input: GameInput) => {
    const updated = await repo.updateGame(id, input);
    setGames((prev) => sortGames(prev.map((g) => (g.id === id ? updated : g))));
  }, []);

  const removeGame = useCallback(async (id: string) => {
    await repo.deleteGame(id);
    setGames((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const addGoal = useCallback(
    async (input: ChessGoalInput) => {
      const created = await repo.createGoal(requireUser(), input);
      setGoals((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editGoal = useCallback(async (id: string, input: ChessGoalInput) => {
    const updated = await repo.updateGoal(id, input);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
  }, []);

  const toggleGoal = useCallback(async (id: string, achieved: boolean) => {
    const updated = await repo.setGoalAchieved(id, achieved);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
  }, []);

  const removeGoal = useCallback(async (id: string) => {
    await repo.deleteGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const addOpening = useCallback(
    async (input: OpeningInput) => {
      const created = await repo.createOpening(requireUser(), input);
      setOpenings((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'tr')));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editOpening = useCallback(async (id: string, input: OpeningInput) => {
    const updated = await repo.updateOpening(id, input);
    setOpenings((prev) => prev.map((o) => (o.id === id ? updated : o)).sort((a, b) => a.name.localeCompare(b.name, 'tr')));
  }, []);

  const removeOpening = useCallback(async (id: string) => {
    await repo.deleteOpening(id);
    setOpenings((prev) => prev.filter((o) => o.id !== id));
  }, []);

  return {
    games, goals, openings, loading, error, reload: load,
    addGame, editGame, removeGame, addGoal, editGoal, toggleGoal, removeGoal, addOpening, editOpening, removeOpening,
  };
}

export type ChessApi = ReturnType<typeof useChess>;
