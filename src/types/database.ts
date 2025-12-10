// Supabase Database Types for 101 Okey Asistanı

export type WinType = 'normal' | 'okey' | 'elden' | 'elden_okey'
export type GameStatus = 'active' | 'finished'

// Game configuration stored in JSONB
export interface GameConfig {
  target_score: number      // Hedef puan (varsayılan: 11 - aslında en düşük kazanır)
  penalty_default: number   // Açmama cezası (varsayılan: 202)
  penalty_extra: number     // Ekstra ceza puanı (varsayılan: 101)
  drop_normal: number       // Normal siler (varsayılan: -101)
  drop_okey: number         // Okey siler (varsayılan: -202)
  drop_elden: number        // Elden siler (varsayılan: -202)
  drop_elden_okey: number   // Elden + Okey siler (varsayılan: -404)
  is_team_mode: boolean     // Eşli mi?
}

// Database table types
export interface Game {
  id: string
  access_code: string
  status: GameStatus
  created_at: string
  config: GameConfig
}

export interface Player {
  id: string
  game_id: string
  name: string
  total_score: number
  position: number // 0-3 arası, eşli modda 0-2 ve 1-3 takım
  created_at: string
}

export interface Round {
  id: string
  game_id: string
  round_number: number
  winner_id: string
  win_type: WinType
  created_at: string
}

export interface Score {
  id: string
  round_id: string
  player_id: string
  value: number
  is_penalty: boolean
  note?: string
  created_at: string
}

// Extended types with relations
export interface PlayerWithScores extends Player {
  scores: Score[]
}

export interface RoundWithScores extends Round {
  scores: Score[]
  winner?: Player
}

export interface GameWithPlayers extends Game {
  players: Player[]
}

export interface GameFull extends Game {
  players: Player[]
  rounds: RoundWithScores[]
}

// Input types for creating/updating
export interface CreateGameInput {
  player_names: [string, string, string, string]
  config?: Partial<GameConfig>
}

export interface CreateRoundInput {
  game_id: string
  winner_id: string
  win_type: WinType
  scores: {
    player_id: string
    value: number
    is_penalty: boolean
    note?: string
  }[]
}

// Default game configuration
export const DEFAULT_CONFIG: GameConfig = {
  target_score: 11,
  penalty_default: 202,
  penalty_extra: 101,
  drop_normal: -101,
  drop_okey: -202,
  drop_elden: -202,
  drop_elden_okey: -404,
  is_team_mode: false,
}

// Helper to get drop value based on win type
export function getDropValue(winType: WinType, config: GameConfig): number {
  switch (winType) {
    case 'normal':
      return config.drop_normal
    case 'okey':
      return config.drop_okey
    case 'elden':
      return config.drop_elden
    case 'elden_okey':
      return config.drop_elden_okey
    default:
      return config.drop_normal
  }
}

// Win type display names in Turkish
export const WIN_TYPE_LABELS: Record<WinType, string> = {
  normal: 'Normal Bitiş',
  okey: 'Okey Attı',
  elden: 'Elden Bitti',
  elden_okey: 'Elden + Okey',
}

