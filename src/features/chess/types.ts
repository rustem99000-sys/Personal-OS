export type TimeControl = 'rapid' | 'blitz' | 'bullet' | 'classical';
export type GameResult = 'win' | 'draw' | 'loss';
export type Color = 'white' | 'black';

export const TIME_CONTROLS: TimeControl[] = ['rapid', 'blitz', 'bullet', 'classical'];
export const TC_LABELS: Record<TimeControl, string> = { rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', classical: 'Klasik' };
export const RESULT_LABELS: Record<GameResult, string> = { win: 'Galibiyet', draw: 'Beraberlik', loss: 'Mağlubiyet' };
export const COLOR_LABELS: Record<Color, string> = { white: 'Beyaz', black: 'Siyah' };

export interface ChessGame {
  id: string;
  user_id: string;
  time_control: TimeControl;
  result: GameResult;
  played_on: string;
  color: Color | null;
  opponent_rating: number | null;
  rating_after: number | null;
  opening: string | null;
  analysis_notes: string | null;
  created_at: string;
}

export interface GameInput {
  time_control: TimeControl;
  result: GameResult;
  played_on: string;
  color: Color | null;
  opponent_rating: number | null;
  rating_after: number | null;
  opening: string | null;
  analysis_notes: string | null;
}

export interface ChessGoal {
  id: string;
  user_id: string;
  time_control: TimeControl | null;
  description: string;
  target_rating: number | null;
  target_date: string | null;
  achieved_at: string | null;
  created_at: string;
}

export interface ChessGoalInput {
  time_control: TimeControl | null;
  description: string;
  target_rating: number | null;
  target_date: string | null;
}

export interface Opening { id: string; user_id: string; name: string; notes: string | null }
export interface OpeningInput { name: string; notes: string | null }
