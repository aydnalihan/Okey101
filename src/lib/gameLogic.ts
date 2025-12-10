/**
 * 101 Okey Asistanı - Oyun Mantığı
 * 
 * Puan hesaplama, ceza kuralları ve oyun mantığı utility fonksiyonları
 */

import type { Player, GameConfig, WinType, Score } from '../types/database'
import { DEFAULT_CONFIG, getDropValue } from '../types/database'

// =============================================
// TYPES
// =============================================

/** Oyuncu el girişi için input tipi */
export interface PlayerRoundInput {
  playerId: string
  didOpen: boolean        // Açtı mı?
  tilePoints: number      // Kalan taş puanı (açtıysa)
  extraPenalty: number    // Ekstra ceza (ör: yanlış hamle +101)
}

/** Hesaplanmış skor sonucu */
export interface CalculatedScore {
  playerId: string
  value: number
  isPenalty: boolean
  breakdown: {
    tilePoints: number
    penalty: number
    drop: number
    extraPenalty: number
  }
}

/** El özeti */
export interface RoundSummary {
  winnerId: string
  winType: WinType
  scores: CalculatedScore[]
  totalPointsDistributed: number
}

/** Oyuncu sıralaması */
export interface PlayerRanking {
  player: Player
  rank: number
  isLeader: boolean
  isLoser: boolean
  scoreDiff: number // Liderle arasındaki fark
}

// =============================================
// SCORE CALCULATION
// =============================================

/**
 * Bir el için tüm skorları hesapla
 * 
 * @param winnerId - Kazanan oyuncunun ID'si
 * @param winType - Kazanma tipi (normal, okey, elden, elden_okey)
 * @param playerInputs - Diğer oyuncuların el bilgileri
 * @param config - Oyun kuralları
 * @returns Hesaplanmış skorlar
 */
export function calculateRoundScores(
  winnerId: string,
  winType: WinType,
  playerInputs: PlayerRoundInput[],
  config: GameConfig = DEFAULT_CONFIG
): RoundSummary {
  const scores: CalculatedScore[] = []
  let totalLoserPoints = 0

  // Kaybedenlerin puanlarını hesapla
  for (const input of playerInputs) {
    if (input.playerId === winnerId) continue

    let tilePoints = 0
    let penalty = 0

    if (!input.didOpen) {
      // Açmadı - varsayılan ceza
      penalty = config.penalty_default
    } else {
      // Açtı - kalan taş puanı
      tilePoints = Math.max(0, input.tilePoints)
    }

    const extraPenalty = Math.max(0, input.extraPenalty)
    const totalValue = tilePoints + penalty + extraPenalty

    scores.push({
      playerId: input.playerId,
      value: totalValue,
      isPenalty: !input.didOpen || extraPenalty > 0,
      breakdown: {
        tilePoints,
        penalty,
        drop: 0,
        extraPenalty,
      },
    })

    totalLoserPoints += totalValue
  }

  // Kazananın siler puanını hesapla
  const dropValue = getDropValue(winType, config)

  scores.push({
    playerId: winnerId,
    value: dropValue,
    isPenalty: false,
    breakdown: {
      tilePoints: 0,
      penalty: 0,
      drop: dropValue,
      extraPenalty: 0,
    },
  })

  return {
    winnerId,
    winType,
    scores,
    totalPointsDistributed: totalLoserPoints + Math.abs(dropValue),
  }
}

/**
 * Açmama cezasını hesapla
 */
export function calculatePenalty(config: GameConfig = DEFAULT_CONFIG): number {
  return config.penalty_default
}

/**
 * Ekstra ceza puanını hesapla (yanlış hamle, okey atma vs)
 */
export function calculateExtraPenalty(config: GameConfig = DEFAULT_CONFIG): number {
  return config.penalty_extra
}

/**
 * Siler değerini hesapla
 */
export function calculateDropValue(
  winType: WinType,
  config: GameConfig = DEFAULT_CONFIG
): number {
  return getDropValue(winType, config)
}

// =============================================
// PLAYER RANKING
// =============================================

/**
 * Oyuncuları puana göre sırala
 * En düşük puan = Lider (1. sıra)
 */
export function rankPlayers(players: Player[]): PlayerRanking[] {
  if (players.length === 0) return []

  // Puana göre sırala (küçükten büyüğe)
  const sorted = [...players].sort((a, b) => a.total_score - b.total_score)
  
  const leaderScore = sorted[0].total_score
  const loserScore = sorted[sorted.length - 1].total_score

  return sorted.map((player, index) => ({
    player,
    rank: index + 1,
    isLeader: player.total_score === leaderScore,
    isLoser: player.total_score === loserScore && players.length > 1,
    scoreDiff: player.total_score - leaderScore,
  }))
}

/**
 * Lideri bul (en düşük puan)
 */
export function findLeader(players: Player[]): Player | null {
  if (players.length === 0) return null
  return players.reduce((min, p) => (p.total_score < min.total_score ? p : min))
}

/**
 * Sonuncuyu bul (en yüksek puan)
 */
export function findLoser(players: Player[]): Player | null {
  if (players.length === 0) return null
  return players.reduce((max, p) => (p.total_score > max.total_score ? p : max))
}

/**
 * İki oyuncu arasındaki puan farkı
 */
export function getScoreDifference(player1: Player, player2: Player): number {
  return Math.abs(player1.total_score - player2.total_score)
}

// =============================================
// GAME STATE HELPERS
// =============================================

/**
 * Oyunun bitmesi gerekip gerekmediğini kontrol et
 * (Örn: bir oyuncu çok yüksek puana ulaştıysa)
 */
export function shouldGameEnd(
  players: Player[],
  _config: GameConfig = DEFAULT_CONFIG
): boolean {
  // Bu oyunda genelde manuel bitirilir
  // Ama isterseniz otomatik bitiş kuralı eklenebilir
  // Örn: Bir oyuncu 1000 puanı geçtiyse
  const maxScore = Math.max(...players.map((p) => p.total_score))
  return maxScore >= 1000
}

/**
 * Eşli modda takım skorlarını hesapla
 * Pozisyon 0-2 = Takım A, Pozisyon 1-3 = Takım B
 */
export function calculateTeamScores(players: Player[]): { teamA: number; teamB: number } {
  const teamA = players
    .filter((p) => p.position === 0 || p.position === 2)
    .reduce((sum, p) => sum + p.total_score, 0)

  const teamB = players
    .filter((p) => p.position === 1 || p.position === 3)
    .reduce((sum, p) => sum + p.total_score, 0)

  return { teamA, teamB }
}

// =============================================
// VALIDATION
// =============================================

/**
 * Taş puanı geçerli mi?
 */
export function isValidTilePoints(points: number): boolean {
  return Number.isInteger(points) && points >= 0 && points <= 500
}

/**
 * Oyuncu ismi geçerli mi?
 */
export function isValidPlayerName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length >= 1 && trimmed.length <= 20
}

/**
 * Erişim kodu geçerli mi?
 */
export function isValidAccessCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/i.test(code.trim())
}

/**
 * El girişini doğrula
 */
export function validateRoundInput(
  winnerId: string,
  playerInputs: PlayerRoundInput[],
  players: Player[]
): { valid: boolean; error?: string } {
  // Kazanan kontrolü
  const winner = players.find((p) => p.id === winnerId)
  if (!winner) {
    return { valid: false, error: 'Geçersiz kazanan seçimi' }
  }

  // Tüm oyuncular için input var mı?
  const inputPlayerIds = new Set(playerInputs.map((i) => i.playerId))
  const otherPlayers = players.filter((p) => p.id !== winnerId)
  
  for (const player of otherPlayers) {
    if (!inputPlayerIds.has(player.id)) {
      return { valid: false, error: `${player.name} için puan girilmedi` }
    }
  }

  // Puan değerleri geçerli mi?
  for (const input of playerInputs) {
    if (input.didOpen && !isValidTilePoints(input.tilePoints)) {
      const player = players.find((p) => p.id === input.playerId)
      return { valid: false, error: `${player?.name || 'Oyuncu'} için geçersiz puan` }
    }
  }

  return { valid: true }
}

// =============================================
// STATISTICS
// =============================================

/**
 * Oyuncu istatistiklerini hesapla
 */
export function calculatePlayerStats(
  playerId: string,
  scores: Score[],
  totalRounds: number
) {
  const playerScores = scores.filter((s) => s.player_id === playerId)
  
  const totalPoints = playerScores.reduce((sum, s) => sum + s.value, 0)
  const penalties = playerScores.filter((s) => s.is_penalty)
  const wins = playerScores.filter((s) => s.value < 0) // Negatif = siler = kazandı
  
  const avgPerRound = totalRounds > 0 ? totalPoints / totalRounds : 0
  const winRate = totalRounds > 0 ? (wins.length / totalRounds) * 100 : 0

  return {
    totalPoints,
    totalRounds,
    wins: wins.length,
    penalties: penalties.length,
    avgPerRound: Math.round(avgPerRound * 10) / 10,
    winRate: Math.round(winRate),
  }
}

/**
 * En yüksek tek el puanı
 */
export function getHighestSingleRoundScore(scores: Score[]): number {
  if (scores.length === 0) return 0
  return Math.max(...scores.filter((s) => s.value > 0).map((s) => s.value))
}

/**
 * En iyi siler (en düşük negatif)
 */
export function getBestDrop(scores: Score[]): number {
  const drops = scores.filter((s) => s.value < 0)
  if (drops.length === 0) return 0
  return Math.min(...drops.map((s) => s.value))
}

