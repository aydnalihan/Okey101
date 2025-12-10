/**
 * 101 Okey Asistanı - Oyun Hook'ları
 * 
 * React hook'ları ile oyun state'i ve hesaplamaları
 */

import { useMemo, useCallback, useState } from 'react'
import { useGame as useGameContext } from '../context/GameContext'
import type { GameConfig } from '../types/database'
import {
  rankPlayers,
  findLeader,
  findLoser,
  calculateTeamScores,
  type PlayerRanking,
} from '../lib/gameLogic'

// Re-export context hook with a different name to avoid confusion
export { useGame as useGameContext } from '../context/GameContext'

// Re-export the new round input hook
export { useRoundInput } from './useRoundInput'
export type { RoundOutcome, PlayerScoreInput, RoundPreview } from './useRoundInput'

// =============================================
// PLAYER RANKING HOOK
// =============================================

/**
 * Oyuncu sıralaması hook'u
 * Memoized hesaplama ile performans optimizasyonu
 */
export function usePlayerRanking() {
  const { players } = useGameContext()

  const rankings = useMemo(() => rankPlayers(players), [players])

  const leader = useMemo(() => findLeader(players), [players])
  const loser = useMemo(() => findLoser(players), [players])

  const getPlayerRank = useCallback(
    (playerId: string): PlayerRanking | null => {
      return rankings.find((r) => r.player.id === playerId) || null
    },
    [rankings]
  )

  return {
    rankings,
    leader,
    loser,
    getPlayerRank,
  }
}

// =============================================
// TEAM SCORES HOOK (Eşli Mod)
// =============================================

/**
 * Takım skorları hook'u (Eşli mod için)
 */
export function useTeamScores() {
  const { players, game } = useGameContext()

  const isTeamMode = game?.config.is_team_mode ?? false

  const teamScores = useMemo(() => {
    if (!isTeamMode) return null
    return calculateTeamScores(players)
  }, [players, isTeamMode])

  const teamAPlayers = useMemo(() => {
    return players.filter((p) => p.position === 0 || p.position === 2)
  }, [players])

  const teamBPlayers = useMemo(() => {
    return players.filter((p) => p.position === 1 || p.position === 3)
  }, [players])

  const leadingTeam = useMemo(() => {
    if (!teamScores) return null
    if (teamScores.teamA < teamScores.teamB) return 'A'
    if (teamScores.teamB < teamScores.teamA) return 'B'
    return 'tie'
  }, [teamScores])

  return {
    isTeamMode,
    teamScores,
    teamAPlayers,
    teamBPlayers,
    leadingTeam,
  }
}

// =============================================
// GAME STATS HOOK
// =============================================

/**
 * Oyun istatistikleri hook'u
 */
export function useGameStats() {
  const { players, rounds, game } = useGameContext()

  const totalRounds = rounds.length

  const stats = useMemo(() => {
    if (players.length === 0) return null

    const sortedByScore = [...players].sort((a, b) => a.total_score - b.total_score)
    const leader = sortedByScore[0]
    const loser = sortedByScore[sortedByScore.length - 1]

    const totalPoints = players.reduce((sum, p) => sum + p.total_score, 0)
    const avgScore = totalPoints / players.length

    // En çok kazanan (en çok negatif puan alan)
    const mostWins = [...players].sort((a, b) => {
      const aWins = rounds.filter((r) => r.winner_id === a.id).length
      const bWins = rounds.filter((r) => r.winner_id === b.id).length
      return bWins - aWins
    })[0]

    const winsCount = rounds.filter((r) => r.winner_id === mostWins?.id).length

    return {
      totalRounds,
      totalPoints,
      avgScore: Math.round(avgScore),
      leader,
      loser,
      scoreDiff: loser.total_score - leader.total_score,
      mostWins: mostWins ? { player: mostWins, count: winsCount } : null,
    }
  }, [players, rounds, totalRounds])

  return {
    totalRounds,
    isActive: game?.status === 'active',
    stats,
  }
}

// =============================================
// ROUND HISTORY HOOK
// =============================================

/**
 * El geçmişi hook'u
 */
export function useRoundHistory() {
  const { rounds, players } = useGameContext()

  const history = useMemo(() => {
    return rounds.map((round) => {
      const winner = players.find((p) => p.id === round.winner_id)
      return {
        ...round,
        winner,
      }
    })
  }, [rounds, players])

  const lastRound = history[0] || null

  return {
    history,
    lastRound,
    totalRounds: history.length,
  }
}

// =============================================
// GAME CONFIG HOOK
// =============================================

/**
 * Oyun ayarları hook'u
 */
export function useGameConfig() {
  const { game } = useGameContext()

  const config: GameConfig | null = game?.config ?? null

  const getConfigValue = useCallback(
    <K extends keyof GameConfig>(key: K): GameConfig[K] | null => {
      return config?.[key] ?? null
    },
    [config]
  )

  return {
    config,
    getConfigValue,
    isTeamMode: config?.is_team_mode ?? false,
    penaltyDefault: config?.penalty_default ?? 202,
    penaltyExtra: config?.penalty_extra ?? 101,
  }
}

// =============================================
// ACCESS CODE HOOK
// =============================================

/**
 * Erişim kodu hook'u
 */
export function useAccessCode() {
  const { game } = useGameContext()
  const [copied, setCopied] = useState(false)

  const accessCode = game?.access_code ?? null

  const copyCode = useCallback(async () => {
    if (!accessCode) return false

    try {
      await navigator.clipboard.writeText(accessCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      return true
    } catch {
      return false
    }
  }, [accessCode])

  return {
    accessCode,
    copied,
    copyCode,
  }
}
