import { fetchAllPages } from '../../lib/paging';
import { supabase } from '../../lib/supabase';
import type { ChessGame, ChessGoal, ChessGoalInput, GameInput, Opening, OpeningInput } from './types';

const GAME = 'id, user_id, time_control, result, played_on, color, opponent_rating, rating_after, opening, analysis_notes, created_at';
const GOAL = 'id, user_id, time_control, description, target_rating, target_date, achieved_at, created_at';
const OPENING = 'id, user_id, name, notes';

export async function listGames(): Promise<ChessGame[]> {
  return fetchAllPages<ChessGame>((from, to) =>
    supabase.from('chess_games').select(GAME).order('played_on', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createGame(userId: string, input: GameInput): Promise<ChessGame> {
  const { data, error } = await supabase.from('chess_games').insert({ ...input, user_id: userId }).select(GAME).single();
  if (error) throw error;
  return data as ChessGame;
}

export async function updateGame(id: string, input: GameInput): Promise<ChessGame> {
  const { data, error } = await supabase.from('chess_games').update(input).eq('id', id).select(GAME).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Maç bulunamadı.');
  return data as ChessGame;
}

export async function deleteGame(id: string): Promise<void> {
  const { data, error } = await supabase.from('chess_games').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Maç bulunamadı.');
}

export async function listGoals(): Promise<ChessGoal[]> {
  return fetchAllPages<ChessGoal>((from, to) =>
    supabase.from('chess_goals').select(GOAL).order('created_at', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createGoal(userId: string, input: ChessGoalInput): Promise<ChessGoal> {
  const { data, error } = await supabase.from('chess_goals').insert({ ...input, user_id: userId }).select(GOAL).single();
  if (error) throw error;
  return data as ChessGoal;
}

export async function updateGoal(id: string, input: ChessGoalInput): Promise<ChessGoal> {
  const { data, error } = await supabase.from('chess_goals').update(input).eq('id', id).select(GOAL).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Hedef bulunamadı.');
  return data as ChessGoal;
}

export async function setGoalAchieved(id: string, achieved: boolean): Promise<ChessGoal> {
  const { data, error } = await supabase
    .from('chess_goals')
    .update({ achieved_at: achieved ? new Date().toISOString() : null })
    .eq('id', id)
    .select(GOAL)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Hedef bulunamadı.');
  return data as ChessGoal;
}

export async function deleteGoal(id: string): Promise<void> {
  const { data, error } = await supabase.from('chess_goals').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Hedef bulunamadı.');
}

export async function listOpenings(): Promise<Opening[]> {
  return fetchAllPages<Opening>((from, to) =>
    supabase.from('chess_openings').select(OPENING).order('name', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createOpening(userId: string, input: OpeningInput): Promise<Opening> {
  const { data, error } = await supabase.from('chess_openings').insert({ ...input, user_id: userId }).select(OPENING).single();
  if (error) throw error;
  return data as Opening;
}

export async function updateOpening(id: string, input: OpeningInput): Promise<Opening> {
  const { data, error } = await supabase.from('chess_openings').update(input).eq('id', id).select(OPENING).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Açılış bulunamadı.');
  return data as Opening;
}

export async function deleteOpening(id: string): Promise<void> {
  const { data, error } = await supabase.from('chess_openings').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Açılış bulunamadı.');
}
