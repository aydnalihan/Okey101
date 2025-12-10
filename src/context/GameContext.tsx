import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type { Game, Player, Round, GameConfig, WinType } from '../types/database'
import {
  supabase,
  getGame,
  createGame as createGameApi,
  createRound as createRoundApi,
  getRounds,
  deleteLastRound,
  endGame,
  subscribeToPlayers,
  subscribeToRounds,
  subscribeToGame,
  saveGameToStorage,
  getGameFromStorage,
  clearGameFromStorage,
} from '../lib/supabase'

// Context state type
interface GameState {
  game: Game | null
  players: Player[]
  rounds: Round[]
  isLoading: boolean
  error: string | null
}

// Context actions type
interface GameActions {
  createGame: (playerNames: [string, string, string, string], config?: Partial<GameConfig>) => Promise<void>
  loadGame: (gameId: string) => Promise<void>
  joinGame: (accessCode: string) => Promise<void>
  addRound: (winnerId: string, winType: WinType, scores: { playerId: string; value: number; isPenalty: boolean }[]) => Promise<void>
  undoLastRound: () => Promise<void>
  finishGame: () => Promise<void>
  leaveGame: () => void
  clearError: () => void
}

// Combined context type
type GameContextType = GameState & GameActions

// Create context
const GameContext = createContext<GameContextType | undefined>(undefined)

// Provider props
interface GameProviderProps {
  children: ReactNode
}

// Provider component
export function GameProvider({ children }: GameProviderProps) {
  const [state, setState] = useState<GameState>({
    game: null,
    players: [],
    rounds: [],
    isLoading: true,
    error: null,
  })

  // Load game from storage on mount
  useEffect(() => {
    const savedGameId = getGameFromStorage()
    if (savedGameId) {
      loadGame(savedGameId).catch(() => {
        // If game doesn't exist anymore, clear storage
        clearGameFromStorage()
        setState((prev) => ({ ...prev, isLoading: false }))
      })
    } else {
      setState((prev) => ({ ...prev, isLoading: false }))
    }
  }, [])

  // Subscribe to realtime updates when game is loaded
  useEffect(() => {
    if (!state.game) return

    const gameId = state.game.id

    // Subscribe to players
    const playersSubscription = subscribeToPlayers(gameId, (players) => {
      setState((prev) => ({ ...prev, players }))
    })

    // Subscribe to rounds
    const roundsSubscription = subscribeToRounds(gameId, (rounds) => {
      setState((prev) => ({ ...prev, rounds }))
    })

    // Subscribe to game status
    const gameSubscription = subscribeToGame(gameId, (game) => {
      setState((prev) => ({ ...prev, game }))
    })

    // Cleanup subscriptions
    return () => {
      supabase.removeChannel(playersSubscription)
      supabase.removeChannel(roundsSubscription)
      supabase.removeChannel(gameSubscription)
    }
  }, [state.game?.id])

  // Create a new game
  const createGame = useCallback(
    async (playerNames: [string, string, string, string], config?: Partial<GameConfig>) => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }))

      try {
        const { game, players } = await createGameApi(playerNames, config)
        saveGameToStorage(game.id)
        setState({
          game,
          players,
          rounds: [],
          isLoading: false,
          error: null,
        })
      } catch (err) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: err instanceof Error ? err.message : 'Oyun oluşturulamadı',
        }))
        throw err
      }
    },
    []
  )

  // Load existing game
  const loadGame = useCallback(async (gameId: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }))

    try {
      const { game, players } = await getGame(gameId)
      const rounds = await getRounds(gameId)
      saveGameToStorage(game.id)
      setState({
        game,
        players,
        rounds,
        isLoading: false,
        error: null,
      })
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Oyun yüklenemedi',
      }))
      throw err
    }
  }, [])

  // Join game by access code
  const joinGame = useCallback(async (accessCode: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }))

    try {
      const { data: game, error } = await supabase
        .from('games')
        .select('*')
        .eq('access_code', accessCode.toUpperCase())
        .single()

      if (error) throw new Error('Oyun bulunamadı')
      if (!game) throw new Error('Oyun bulunamadı')

      await loadGame(game.id)
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Oyuna katılınamadı',
      }))
      throw err
    }
  }, [loadGame])

  // Add a new round
  const addRound = useCallback(
    async (
      winnerId: string,
      winType: WinType,
      scores: { playerId: string; value: number; isPenalty: boolean }[]
    ) => {
      if (!state.game) throw new Error('Oyun yüklenmedi')

      try {
        const { round, players } = await createRoundApi(state.game.id, winnerId, winType, scores)
        setState((prev) => ({
          ...prev,
          players,
          rounds: [round as Round, ...prev.rounds],
        }))
      } catch (err) {
        setState((prev) => ({
          ...prev,
          error: err instanceof Error ? err.message : 'El kaydedilemedi',
        }))
        throw err
      }
    },
    [state.game]
  )

  // Undo last round
  const undoLastRound = useCallback(async () => {
    if (!state.game) throw new Error('Oyun yüklenmedi')
    if (state.rounds.length === 0) throw new Error('Geri alınacak el yok')

    try {
      const players = await deleteLastRound(state.game.id)
      setState((prev) => ({
        ...prev,
        players,
        rounds: prev.rounds.slice(1),
      }))
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : 'El geri alınamadı',
      }))
      throw err
    }
  }, [state.game, state.rounds])

  // Finish game
  const finishGame = useCallback(async () => {
    if (!state.game) throw new Error('Oyun yüklenmedi')

    try {
      await endGame(state.game.id)
      setState((prev) => ({
        ...prev,
        game: prev.game ? { ...prev.game, status: 'finished' } : null,
      }))
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : 'Oyun bitirilemedi',
      }))
      throw err
    }
  }, [state.game])

  // Leave game
  const leaveGame = useCallback(() => {
    clearGameFromStorage()
    setState({
      game: null,
      players: [],
      rounds: [],
      isLoading: false,
      error: null,
    })
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  const value: GameContextType = {
    ...state,
    createGame,
    loadGame,
    joinGame,
    addRound,
    undoLastRound,
    finishGame,
    leaveGame,
    clearError,
  }

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

// Hook to use game context
export function useGame() {
  const context = useContext(GameContext)
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider')
  }
  return context
}

