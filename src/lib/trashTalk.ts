/**
 * 101 Okey Asistanı - Trash Talk Engine 🎤
 * 
 * Oyun olaylarına göre komik Türkçe mesajlar üreten motor
 */

import type { Player, WinType } from '../types/database'

// =============================================
// TYPES
// =============================================

export type TrashTalkCategory = 
  | 'did_not_open'      // Açmadı
  | 'huge_penalty'      // Çok yüksek ceza
  | 'winner_normal'     // Normal kazandı
  | 'winner_okey'       // Okey attı
  | 'winner_elden'      // Elden bitti
  | 'winner_elden_okey' // Elden + Okey
  | 'leader_change'     // Lider değişti
  | 'big_comeback'      // Büyük geri dönüş
  | 'losing_streak'     // Üst üste kaybediyor
  | 'winning_streak'    // Üst üste kazanıyor
  | 'close_game'        // Çok yakın skor
  | 'huge_lead'         // Çok büyük fark
  | 'first_blood'       // İlk el
  | 'milestone'         // Önemli sayı (500, 1000 vs)

export interface TrashTalkMessage {
  category: TrashTalkCategory
  message: string
  targetPlayer?: string
  emoji?: string
}

// =============================================
// MESSAGE POOLS
// =============================================

const MESSAGES = {
  did_not_open: [
    "Taşlar yapışık galiba? 🤔",
    "İzlemeye mi geldik? 👀",
    "Eller cebe, gözler sahneye! 🎭",
    "Açmak mı? O da ne? 😅",
    "Taşlar birbirini seviyor, ayıramadı! 💕",
    "Strateji bu olsa gerek... 🧠",
    "Sabır taşı çatladı ama el açılmadı! 💎",
    "Açmamak da bir stratejidir... Kaybetmek de! 📉",
    "El mi bu, kapalı kutu mu? 📦",
    "Düşünsene açsaydın... Düşünme, daha kötü! 🤯",
  ],
  
  huge_penalty: [
    "Cüzdan ağladı! 💸",
    "Bu nasıl bir el böyle? 😱",
    "Puan mı topluyorsun yoksa? 📈",
    "Rekor kırıldı galiba! 🏆",
    "Hesap makinesi yoruldu! 🔢",
    "Bu el anılacak... Kötü anlamda! 📖",
    "Hayırlı olsun, ev aldın galiba? 🏠",
    "Puan fırtınası! ⛈️",
  ],

  winner_normal: [
    "Temiz iş! 👏",
    "Güzel kapattın! ✨",
    "Usta işi! 🎯",
    "Helal olsun! 💪",
    "Tam zamanında! ⏰",
  ],

  winner_okey: [
    "Şov yapma, sadede gel! 🎪",
    "Okey attı, ortalık karıştı! 🌪️",
    "Kafa attı kafayı yedi! 🤯",
    "Okey mi bu, bomba mı? 💣",
    "Vay be, cesarete bak! 🦁",
    "Risk seven adam! 🎰",
    "Okey'i gördüler, kalpler durdu! 💔",
    "Efsane hareket! ⭐",
  ],

  winner_elden: [
    "Hiç açmadan bitirdi! 🎩",
    "Sihirbaz mısın sen? 🪄",
    "Elden bitti, akıllar durdu! 🧠",
    "Bu nasıl bir el? 😲",
    "Gizli ajan mıydı bu? 🕵️",
    "Taşları saklayıp bitirdi! 📦",
  ],

  winner_elden_okey: [
    "EFSANE! Elden + Okey! 🏆👑",
    "Bu adam başka bir şey! 🚀",
    "Tarih yazıldı! 📜",
    "Yıkım bu, yıkım! 💥",
    "Herkes şok, herkes mağlup! 😵",
    "Böyle bir şey görmedim! 🤩",
    "GOAT! 🐐",
    "Masa paramparça! 💔",
  ],

  leader_change: [
    "Tahtlar sallandı! 👑",
    "Yeni bir lider doğdu! ⭐",
    "Sürpriz lider değişikliği! 🔄",
    "Kral düştü, yaşasın yeni kral! 🎭",
  ],

  big_comeback: [
    "Büyük geri dönüş! 🔥",
    "Asla vazgeçme! 💪",
    "Feniks gibi yükseliyor! 🐦‍🔥",
    "Kim demiş bitti diye? 😏",
    "Comeback is real! 📈",
  ],

  losing_streak: [
    "Dürbün verin, zirveyi göremiyor! 🔭",
    "Bugün senin günün değil galiba... 📅",
    "Sabredin, belki bir gün kazanır! 🤞",
    "Kara bulutlar geldi! ☁️",
    "Şanssızlık posteri olmuş! 🖼️",
  ],

  winning_streak: [
    "Durdurun şunu! 🛑",
    "Tanrı mı bu? 🙏",
    "Makine gibi çalışıyor! 🤖",
    "Rakipsiz! 👊",
    "Series kazanıyor! 📊",
  ],

  close_game: [
    "Çok yakın! Gerilim dorukta! 😰",
    "Her el kritik! ⚡",
    "Bu iş son elde belli olur! 🎲",
    "Kıran kırana! 💥",
  ],

  huge_lead: [
    "Fark açılıyor! 📏",
    "Bu yarış bitti mi? 🏁",
    "Lider tur attı galiba! 🔄",
    "Uçurum var arada! 🏔️",
  ],

  first_blood: [
    "İlk kan! 🩸",
    "Oyun başladı! 🎬",
    "İlk el bitti, savaş başlasın! ⚔️",
  ],

  milestone: [
    "500 puan! Yarım binyıl! 🎊",
    "1000 puan! Binyılı devirdi! 🎆",
    "Tarihi an! 📸",
  ],
}

// =============================================
// MESSAGE GENERATOR
// =============================================

/**
 * Rastgele mesaj seç
 */
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Kategori için mesaj üret
 */
export function getTrashTalkMessage(
  category: TrashTalkCategory,
  playerName?: string
): TrashTalkMessage {
  const pool = MESSAGES[category]
  const message = pickRandom(pool)
  
  return {
    category,
    message: playerName ? `${playerName}: ${message}` : message,
    targetPlayer: playerName,
  }
}

// =============================================
// EVENT-BASED GENERATORS
// =============================================

/**
 * Açmama durumu için mesaj
 */
export function getDidNotOpenMessage(player: Player): TrashTalkMessage {
  return getTrashTalkMessage('did_not_open', player.name)
}

/**
 * Yüksek ceza için mesaj
 */
export function getHugePenaltyMessage(player: Player, points: number): TrashTalkMessage {
  const msg = getTrashTalkMessage('huge_penalty', player.name)
  return {
    ...msg,
    message: `${player.name}: ${msg.message.split(': ')[1]} (${points} puan!)`,
  }
}

/**
 * Kazanma tipi için mesaj
 */
export function getWinnerMessage(player: Player, winType: WinType): TrashTalkMessage {
  const categoryMap: Record<WinType, TrashTalkCategory> = {
    normal: 'winner_normal',
    okey: 'winner_okey',
    elden: 'winner_elden',
    elden_okey: 'winner_elden_okey',
  }
  return getTrashTalkMessage(categoryMap[winType], player.name)
}

/**
 * Lider değişimi için mesaj
 */
export function getLeaderChangeMessage(newLeader: Player): TrashTalkMessage {
  return getTrashTalkMessage('leader_change', newLeader.name)
}

/**
 * Büyük puan farkı için mesaj
 */
export function getHugeLeadMessage(leader: Player, loser: Player, diff: number): TrashTalkMessage {
  const msg = getTrashTalkMessage('huge_lead')
  return {
    ...msg,
    message: `${leader.name} vs ${loser.name}: ${msg.message} (${diff} puan fark)`,
  }
}

/**
 * Yakın oyun için mesaj
 */
export function getCloseGameMessage(players: Player[]): TrashTalkMessage {
  const sorted = [...players].sort((a, b) => a.total_score - b.total_score)
  const diff = sorted[sorted.length - 1].total_score - sorted[0].total_score
  const msg = getTrashTalkMessage('close_game')
  return {
    ...msg,
    message: `${msg.message} (Sadece ${diff} puan fark!)`,
  }
}

// =============================================
// SMART MESSAGE SELECTOR
// =============================================

interface RoundResult {
  winner: Player
  winType: WinType
  scores: { player: Player; value: number; didOpen: boolean }[]
  previousLeader?: Player
  newLeader: Player
  roundNumber: number
}

/**
 * El sonucuna göre en uygun mesajları seç
 */
export function getMessagesForRound(result: RoundResult): TrashTalkMessage[] {
  const messages: TrashTalkMessage[] = []

  // 1. İlk el mi?
  if (result.roundNumber === 1) {
    messages.push(getTrashTalkMessage('first_blood'))
  }

  // 2. Kazananın mesajı (özel kazanma tipleri öncelikli)
  if (result.winType !== 'normal') {
    messages.push(getWinnerMessage(result.winner, result.winType))
  }

  // 3. Açmayanlara mesaj
  const didNotOpen = result.scores.filter((s) => !s.didOpen && s.player.id !== result.winner.id)
  if (didNotOpen.length > 0) {
    // Sadece bir kişiye mesaj at (en yüksek cezalıya)
    const worst = didNotOpen.sort((a, b) => b.value - a.value)[0]
    messages.push(getDidNotOpenMessage(worst.player))
  }

  // 4. Çok yüksek ceza alanlar (202+ ve açmış olanlar)
  const hugePenalties = result.scores.filter(
    (s) => s.didOpen && s.value >= 150 && s.player.id !== result.winner.id
  )
  if (hugePenalties.length > 0) {
    const worst = hugePenalties.sort((a, b) => b.value - a.value)[0]
    messages.push(getHugePenaltyMessage(worst.player, worst.value))
  }

  // 5. Lider değişimi
  if (result.previousLeader && result.newLeader.id !== result.previousLeader.id) {
    messages.push(getLeaderChangeMessage(result.newLeader))
  }

  // En fazla 2 mesaj döndür (çok fazla mesaj kafa karıştırır)
  return messages.slice(0, 2)
}

// =============================================
// MILESTONE CHECKER
// =============================================

/**
 * Milestone kontrolü (500, 1000 puan vs)
 */
export function checkMilestone(
  player: Player,
  previousScore: number
): TrashTalkMessage | null {
  const milestones = [500, 1000, 1500, 2000]
  
  for (const milestone of milestones) {
    if (previousScore < milestone && player.total_score >= milestone) {
      return {
        category: 'milestone',
        message: `${player.name} ${milestone} puanı geçti! 🎊`,
        targetPlayer: player.name,
      }
    }
  }
  
  return null
}

// =============================================
// GAME END MESSAGES
// =============================================

/**
 * Oyun sonu mesajı
 */
export function getGameEndMessage(
  winner: Player,
  loser: Player,
  scoreDiff: number
): string {
  const messages = [
    `🏆 ${winner.name} kazandı! ${loser.name}'e ${scoreDiff} puan fark attı!`,
    `👑 Zafer ${winner.name}'in! ${loser.name} ${scoreDiff} puan geride kaldı.`,
    `🎉 ${winner.name} şampiyon! ${loser.name} ise çok üzgün... Tebrikler!`,
    `⭐ ${winner.name} masanın hakimi oldu! ${loser.name} tahtı devretti.`,
  ]
  return pickRandom(messages)
}

