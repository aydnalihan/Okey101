import { createClient } from '@supabase/supabase-js'
import type { Game, Player, Round, Score, GameConfig, WinType } from '../types/database'

// Environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables!')
  console.error('Please create a .env.local file with:')
  console.error('VITE_SUPABASE_URL=your_supabase_url')
  console.error('VITE_SUPABASE_ANON_KEY=your_supabase_anon_key')
}

// Create Supabase client
export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

// =============================================
// GAME OPERATIONS
// =============================================

/**
 * Create a new game with 4 players
 */
export async function createGame(
  playerNames: [string, string, string, string],
  config?: Partial<GameConfig>
) {
  // Generate unique access code
  const accessCode = generateAccessCode()

  // Create game
  const { data: game, error: gameError } = await supabase
    .from('games')
    .insert({
      access_code: accessCode,
      config: config ? { ...getDefaultConfig(), ...config } : getDefaultConfig(),
    })
    .select()
    .single()

  if (gameError) throw gameError
  if (!game) throw new Error('Failed to create game')

  // Create players
  const playersToInsert = playerNames.map((name, index) => ({
    game_id: game.id,
    name,
    position: index,
  }))

  const { data: players, error: playersError } = await supabase
    .from('players')
    .insert(playersToInsert)
    .select()

  if (playersError) throw playersError

  return { game: game as Game, players: players as Player[] }
}

/**
 * Get game by ID with players
 */
export async function getGame(gameId: string) {
  const { data: game, error: gameError } = await supabase
    .from('games')
    .select('*')
    .eq('id', gameId)
    .single()

  if (gameError) throw gameError

  const { data: players, error: playersError } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
    .order('position')

  if (playersError) throw playersError

  return { game: game as Game, players: players as Player[] }
}

/**
 * Find game by access code
 */
export async function findGameByCode(accessCode: string) {
  const { data: game, error } = await supabase
    .from('games')
    .select('*')
    .eq('access_code', accessCode.toUpperCase())
    .single()

  if (error) throw error
  return game as Game
}

/**
 * End a game
 */
export async function endGame(gameId: string) {
  const { error } = await supabase
    .from('games')
    .update({ status: 'finished' })
    .eq('id', gameId)

  if (error) throw error
}

// =============================================
// ROUND OPERATIONS
// =============================================

/**
 * Create a new round with scores
 */
export async function createRound(
  gameId: string,
  winnerId: string,
  winType: WinType,
  scores: { playerId: string; value: number; isPenalty: boolean; note?: string }[]
) {
  // Get next round number
  const { data: rounds } = await supabase
    .from('rounds')
    .select('round_number')
    .eq('game_id', gameId)
    .order('round_number', { ascending: false })
    .limit(1)

  const nextRoundNumber = rounds && rounds.length > 0 ? rounds[0].round_number + 1 : 1

  // Create round
  const { data: round, error: roundError } = await supabase
    .from('rounds')
    .insert({
      game_id: gameId,
      round_number: nextRoundNumber,
      winner_id: winnerId,
      win_type: winType,
    })
    .select()
    .single()

  if (roundError) throw roundError
  if (!round) throw new Error('Failed to create round')

  // Create scores
  const scoresToInsert = scores.map((s) => ({
    round_id: round.id,
    player_id: s.playerId,
    value: s.value,
    is_penalty: s.isPenalty,
    note: s.note,
  }))

  const { error: scoresError } = await supabase.from('scores').insert(scoresToInsert)

  if (scoresError) throw scoresError

  // Fetch updated player scores
  const { data: players, error: playersError } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
    .order('position')

  if (playersError) throw playersError

  return { round: round as Round, players: players as Player[] }
}

/**
 * Get all rounds for a game
 */
export async function getRounds(gameId: string) {
  const { data: rounds, error: roundsError } = await supabase
    .from('rounds')
    .select(`
      *,
      scores (*),
      winner:players!winner_id (*)
    `)
    .eq('game_id', gameId)
    .order('round_number', { ascending: false })

  if (roundsError) throw roundsError
  return rounds as (Round & { scores: Score[]; winner: Player })[]
}

/**
 * Delete last round (undo)
 */
export async function deleteLastRound(gameId: string) {
  // Get last round
  const { data: rounds } = await supabase
    .from('rounds')
    .select('id')
    .eq('game_id', gameId)
    .order('round_number', { ascending: false })
    .limit(1)

  if (!rounds || rounds.length === 0) {
    throw new Error('No rounds to delete')
  }

  const lastRoundId = rounds[0].id

  // Delete round (scores will cascade)
  const { error } = await supabase.from('rounds').delete().eq('id', lastRoundId)

  if (error) throw error

  // Refetch players to get updated scores
  const { data: players } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
    .order('position')

  return players as Player[]
}

// =============================================
// REALTIME SUBSCRIPTIONS
// =============================================

/**
 * Subscribe to player score changes
 */
export function subscribeToPlayers(
  gameId: string,
  callback: (players: Player[]) => void
) {
  return supabase
    .channel(`players:${gameId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `game_id=eq.${gameId}`,
      },
      async () => {
        // Refetch all players when any change occurs
        const { data } = await supabase
          .from('players')
          .select('*')
          .eq('game_id', gameId)
          .order('position')

        if (data) callback(data as Player[])
      }
    )
    .subscribe()
}

/**
 * Subscribe to round changes
 */
export function subscribeToRounds(
  gameId: string,
  callback: (rounds: Round[]) => void
) {
  return supabase
    .channel(`rounds:${gameId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'rounds',
        filter: `game_id=eq.${gameId}`,
      },
      async () => {
        const rounds = await getRounds(gameId)
        callback(rounds)
      }
    )
    .subscribe()
}

/**
 * Subscribe to game status changes
 */
export function subscribeToGame(gameId: string, callback: (game: Game) => void) {
  return supabase
    .channel(`game:${gameId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'games',
        filter: `id=eq.${gameId}`,
      },
      (payload) => {
        callback(payload.new as Game)
      }
    )
    .subscribe()
}

// =============================================
// HELPERS
// =============================================

/**
 * Generate a random 6-character access code
 */
function generateAccessCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // Exclude confusing characters (0, O, I, 1, L)
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

/**
 * Get default game configuration
 */
function getDefaultConfig(): GameConfig {
  return {
    target_score: 11,
    penalty_default: 202,
    penalty_extra: 101,
    drop_normal: -101,
    drop_okey: -202,
    drop_elden: -202,
    drop_elden_okey: -404,
    is_team_mode: false,
  }
}

// =============================================
// LOCAL STORAGE HELPERS
// =============================================

const STORAGE_KEY = 'okey101_current_game'

/**
 * Save current game ID to local storage
 */
export function saveGameToStorage(gameId: string) {
  localStorage.setItem(STORAGE_KEY, gameId)
}

/**
 * Get current game ID from local storage
 */
export function getGameFromStorage(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

/**
 * Clear game from local storage
 */
export function clearGameFromStorage() {
  localStorage.removeItem(STORAGE_KEY)
}

