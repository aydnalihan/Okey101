/**
 * El Girişi Hook'u
 * 
 * Hem "Biri Bitti" hem "Taş Bitti" senaryolarını destekler
 */

import { useState, useCallback, useMemo } from 'react'
import { useGame } from '../context/GameContext'
import type { WinType, GameConfig } from '../types/database'

// =============================================
// TYPES
// =============================================

export type RoundOutcome = 'someone_finished' | 'deck_empty'

export interface PlayerScoreInput {
  playerId: string
  didOpen: boolean       // Açtı mı?
  tilePoints: number     // Kalan taş puanı
  extraPenalty: number   // Ekstra ceza
}

export interface RoundInputState {
  outcome: RoundOutcome
  winnerId: string | null
  winType: WinType
  playerInputs: Map<string, PlayerScoreInput>
}

export interface CalculatedPlayerScore {
  playerId: string
  playerName: string
  value: number
  isPenalty: boolean
  isWinner: boolean
  isLowestInDeckEmpty: boolean
}

export interface RoundPreview {
  outcome: RoundOutcome
  winnerId: string | null
  winType: WinType
  scores: CalculatedPlayerScore[]
}

// =============================================
// HOOK
// =============================================

export function useRoundInput() {
  const { players, game, addRound } = useGame()
  const config = game?.config

  const [state, setState] = useState<RoundInputState>({
    outcome: 'someone_finished',
    winnerId: null,
    winType: 'normal',
    playerInputs: new Map(),
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // =============================================
  // ACTIONS
  // =============================================

  // Set round outcome (someone finished vs deck empty)
  const setOutcome = useCallback((outcome: RoundOutcome) => {
    setState((prev) => ({
      ...prev,
      outcome,
      winnerId: outcome === 'deck_empty' ? null : prev.winnerId,
    }))
    setError(null)
  }, [])

  // Set winner (only for someone_finished)
  const setWinner = useCallback((playerId: string) => {
    setState((prev) => ({
      ...prev,
      winnerId: playerId,
    }))
    setError(null)
  }, [])

  // Set win type
  const setWinType = useCallback((type: WinType) => {
    setState((prev) => ({
      ...prev,
      winType: type,
    }))
  }, [])

  // Update player input
  const updatePlayerInput = useCallback((playerId: string, input: Partial<PlayerScoreInput>) => {
    setState((prev) => {
      const newInputs = new Map(prev.playerInputs)
      const existing = newInputs.get(playerId) || {
        playerId,
        didOpen: true,
        tilePoints: 0,
        extraPenalty: 0,
      }
      newInputs.set(playerId, { ...existing, ...input })
      return { ...prev, playerInputs: newInputs }
    })
    setError(null)
  }, [])

  // Initialize all player inputs
  const initializeAllInputs = useCallback(() => {
    const newInputs = new Map<string, PlayerScoreInput>()
    players.forEach((player) => {
      newInputs.set(player.id, {
        playerId: player.id,
        didOpen: true,
        tilePoints: 0,
        extraPenalty: 0,
      })
    })
    setState((prev) => ({ ...prev, playerInputs: newInputs }))
  }, [players])

  // Reset all inputs
  const resetInputs = useCallback(() => {
    setState({
      outcome: 'someone_finished',
      winnerId: null,
      winType: 'normal',
      playerInputs: new Map(),
    })
    setError(null)
  }, [])

  // =============================================
  // COMPUTED VALUES
  // =============================================

  // Get winner player
  const winner = useMemo(() => {
    if (!state.winnerId) return null
    return players.find((p) => p.id === state.winnerId) || null
  }, [state.winnerId, players])

  // Other players (excluding winner)
  const otherPlayers = useMemo(() => {
    if (state.outcome === 'deck_empty') return players
    return players.filter((p) => p.id !== state.winnerId)
  }, [players, state.winnerId, state.outcome])

  // Calculate preview
  const preview = useMemo((): RoundPreview | null => {
    if (!config) return null

    const scores: CalculatedPlayerScore[] = []

    if (state.outcome === 'someone_finished') {
      // Someone finished - winner gets drop, others get penalty
      if (!state.winnerId) return null

      // Calculate drop value for winner
      const dropValue = getDropValue(state.winType, config)
      const winnerPlayer = players.find((p) => p.id === state.winnerId)
      
      if (winnerPlayer) {
        scores.push({
          playerId: winnerPlayer.id,
          playerName: winnerPlayer.name,
          value: dropValue,
          isPenalty: false,
          isWinner: true,
          isLowestInDeckEmpty: false,
        })
      }

      // Others
      players.forEach((player) => {
        if (player.id === state.winnerId) return

        const input = state.playerInputs.get(player.id)
        let value = 0

        if (!input?.didOpen) {
          // Didn't open - default penalty
          value = config.penalty_default
        } else {
          // Opened - tile points + extra penalty
          value = (input?.tilePoints || 0) + (input?.extraPenalty || 0)
        }

        scores.push({
          playerId: player.id,
          playerName: player.name,
          value,
          isPenalty: !input?.didOpen || (input?.extraPenalty || 0) > 0,
          isWinner: false,
          isLowestInDeckEmpty: false,
        })
      })
    } else {
      // Deck empty - everyone gets penalty based on remaining tiles
      // No one gets drop (siler)
      
      let lowestValue = Infinity
      let lowestPlayerId: string | null = null

      // First pass - calculate all scores
      players.forEach((player) => {
        const input = state.playerInputs.get(player.id)
        let value = 0

        if (!input?.didOpen) {
          value = config.penalty_default
        } else {
          value = (input?.tilePoints || 0) + (input?.extraPenalty || 0)
        }

        if (value < lowestValue) {
          lowestValue = value
          lowestPlayerId = player.id
        }

        scores.push({
          playerId: player.id,
          playerName: player.name,
          value,
          isPenalty: true,
          isWinner: false,
          isLowestInDeckEmpty: false,
        })
      })

      // Mark lowest scorer
      const lowestIndex = scores.findIndex((s) => s.playerId === lowestPlayerId)
      if (lowestIndex >= 0) {
        scores[lowestIndex].isLowestInDeckEmpty = true
      }
    }

    return {
      outcome: state.outcome,
      winnerId: state.winnerId,
      winType: state.winType,
      scores,
    }
  }, [state, players, config])

  // Validation
  const validation = useMemo(() => {
    if (state.outcome === 'someone_finished' && !state.winnerId) {
      return { valid: false, error: 'Kazanan seçilmedi' }
    }

    // Check if all necessary inputs are filled
    const playersToCheck = state.outcome === 'deck_empty' 
      ? players 
      : players.filter((p) => p.id !== state.winnerId)

    for (const player of playersToCheck) {
      const input = state.playerInputs.get(player.id)
      if (!input) {
        return { valid: false, error: `${player.name} için puan girilmedi` }
      }
    }

    return { valid: true, error: null }
  }, [state, players])

  // =============================================
  // SUBMIT
  // =============================================

  const submitRound = useCallback(async (): Promise<boolean> => {
    if (!validation.valid) {
      setError(validation.error || 'Geçersiz giriş')
      return false
    }

    if (!preview) {
      setError('Önizleme oluşturulamadı')
      return false
    }

    setIsSubmitting(true)
    setError(null)

    try {
      // Prepare scores for API
      const scores = preview.scores.map((s) => ({
        playerId: s.playerId,
        value: s.value,
        isPenalty: s.isPenalty,
      }))

      // For deck_empty, we still need to pass a winner_id
      // We'll use the player with lowest score as "winner" for record keeping
      // But they don't get a drop value
      let effectiveWinnerId = state.winnerId

      if (state.outcome === 'deck_empty') {
        // Find player with lowest score
        const lowest = preview.scores.reduce((min, s) => 
          s.value < min.value ? s : min
        )
        effectiveWinnerId = lowest.playerId
      }

      if (!effectiveWinnerId) {
        throw new Error('Kazanan belirlenemedi')
      }

      // Use 'normal' win type for deck_empty (no drop applied)
      const effectiveWinType = state.outcome === 'deck_empty' ? 'normal' : state.winType

      await addRound(effectiveWinnerId, effectiveWinType, scores)
      resetInputs()
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'El kaydedilemedi')
      return false
    } finally {
      setIsSubmitting(false)
    }
  }, [validation, preview, state, addRound, resetInputs])

  // =============================================
  // RETURN
  // =============================================

  return {
    // State
    outcome: state.outcome,
    winnerId: state.winnerId,
    winType: state.winType,
    playerInputs: state.playerInputs,
    
    // Computed
    winner,
    otherPlayers,
    preview,
    validation,
    
    // Actions
    setOutcome,
    setWinner,
    setWinType,
    updatePlayerInput,
    initializeAllInputs,
    resetInputs,
    submitRound,
    
    // Status
    isSubmitting,
    error,
  }
}

// =============================================
// HELPERS
// =============================================

function getDropValue(winType: WinType, config: GameConfig): number {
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

