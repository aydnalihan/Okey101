import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Trophy, LogOut, Share2, History, Plus, Users, Crown } from 'lucide-react'
import { Button, Card, ToastContainer, useToast } from '../components/ui'
import { PlayerCard, InputModal, RoundHistory } from '../components/game'
import { useGame } from '../context/GameContext'
import { usePlayerRanking, useAccessCode, useGameStats, useTeamScores } from '../hooks/useGame'
import { cn } from '../lib/utils'
import { 
  getWinnerMessage, 
  getDidNotOpenMessage, 
  getHugePenaltyMessage
} from '../lib/trashTalk'
import type { WinType } from '../types/database'

export default function Dashboard() {
  const navigate = useNavigate()
  const { gameId } = useParams<{ gameId: string }>()
  const { game, players, rounds, isLoading, loadGame, leaveGame } = useGame()
  const { rankings } = usePlayerRanking()
  const { accessCode, copyCode, copied } = useAccessCode()
  const { totalRounds, stats } = useGameStats()
  const { isTeamMode, teamScores, leadingTeam } = useTeamScores()
  
  // Modals
  const [isInputModalOpen, setIsInputModalOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  
  // Toast
  const { toasts, addToast, removeToast } = useToast()
  
  // Track previous state for trash talk
  const [previousScores, setPreviousScores] = useState<Map<string, number>>(new Map())
  const previousRoundCount = useRef(0)
  const previousLeaderId = useRef<string | null>(null)

  // Load game if not loaded
  useEffect(() => {
    if (!game && gameId && !isLoading) {
      loadGame(gameId).catch(() => {
        navigate('/')
      })
    }
  }, [game, gameId, isLoading, loadGame, navigate])

  // Redirect if no game
  useEffect(() => {
    if (!isLoading && !game && !gameId) {
      navigate('/')
    }
  }, [isLoading, game, gameId, navigate])

  // Track round changes and trigger trash talk
  useEffect(() => {
    if (rounds.length > previousRoundCount.current && rounds.length > 0) {
      // A new round was added! Trigger trash talk
      const latestRound = rounds[0] // rounds are sorted newest first
      triggerTrashTalk(latestRound)
    }
    previousRoundCount.current = rounds.length
  }, [rounds])

  // Track leader changes
  useEffect(() => {
    if (players.length > 0) {
      const sorted = [...players].sort((a, b) => a.total_score - b.total_score)
      const currentLeaderId = sorted[0]?.id

      // Check if leader changed
      if (previousLeaderId.current && currentLeaderId !== previousLeaderId.current) {
        const newLeader = players.find(p => p.id === currentLeaderId)
        if (newLeader) {
          addToast({
            message: `👑 ${newLeader.name} yeni lider oldu!`,
            type: 'info',
            duration: 4000,
          })
        }
      }
      previousLeaderId.current = currentLeaderId
    }
  }, [players, addToast])

  // Track score changes for animations
  useEffect(() => {
    if (players.length > 0) {
      const newScores = new Map<string, number>()
      players.forEach((p) => newScores.set(p.id, p.total_score))
      setPreviousScores(newScores)
    }
  }, [players])

  // Trigger trash talk based on round result
  const triggerTrashTalk = useCallback((round: { winner_id: string; win_type: WinType }) => {
    const winner = players.find(p => p.id === round.winner_id)
    if (!winner) return

    // Winner message for special wins
    if (round.win_type !== 'normal') {
      const msg = getWinnerMessage(winner, round.win_type)
      addToast({
        message: msg.message,
        type: 'success',
        duration: 5000,
      })
    }

    // Check for high scores (players with score > 50 in this round)
    // Since we don't have per-round scores here, check total score changes
    players.forEach(player => {
      if (player.id === winner.id) return
      
      const prevScore = previousScores.get(player.id) || 0
      const scoreDiff = player.total_score - prevScore

      // Did not open (got 202 or penalty_default)
      if (scoreDiff >= 200) {
        setTimeout(() => {
          const msg = getDidNotOpenMessage(player)
          addToast({
            message: msg.message,
            type: 'warning',
            duration: 5000,
          })
        }, 800)
      }
      // High penalty (100-199)
      else if (scoreDiff >= 100) {
        setTimeout(() => {
          const msg = getHugePenaltyMessage(player, scoreDiff)
          addToast({
            message: msg.message,
            type: 'error',
            duration: 5000,
          })
        }, 800)
      }
      // Medium score (50-99) - easier trigger for testing
      else if (scoreDiff >= 50) {
        setTimeout(() => {
          addToast({
            message: `${player.name}: ${scoreDiff} puan aldı! 📈`,
            type: 'info',
            duration: 4000,
          })
        }, 500)
      }
    })
  }, [players, previousScores, addToast])

  // Handle round success
  const handleRoundSuccess = useCallback(() => {
    addToast({
      message: '✅ El kaydedildi!',
      type: 'success',
      duration: 3000,
    })
    // Trash talk will be triggered by the rounds useEffect
  }, [addToast])

  // Handle leave game - FORCE RELOAD VERSION
  const handleLeave = useCallback(() => {
    const confirmed = window.confirm('Oyundan çıkmak istediğinize emin misiniz?')
    if (confirmed) {
      // Clear everything
      leaveGame()
      // Force full page reload to completely reset state
      window.location.href = '/'
    }
  }, [leaveGame])

  if (isLoading || !game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-12 h-12 text-emerald-400 animate-pulse mx-auto mb-4" />
          <p className="text-slate-400">Oyun yükleniyor...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col safe-bottom pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-sm border-b border-slate-800">
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-emerald-400" />
                101 Okey
              </h1>
              <p className="text-sm text-slate-400 flex items-center gap-2">
                <span>El: {totalRounds}</span>
                {isTeamMode && (
                  <>
                    <span>•</span>
                    <Users className="w-3 h-3" />
                    <span>Eşli</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Access Code */}
              <Button
                variant="ghost"
                size="sm"
                onClick={copyCode}
                className="font-mono text-xs"
              >
                <Share2 className="w-4 h-4 mr-1.5" />
                {copied ? '✓' : accessCode}
              </Button>

              {/* Leave Game - More Visible */}
              <Button 
                variant="danger" 
                size="sm" 
                onClick={handleLeave}
                className="bg-red-900/50 hover:bg-red-800/50 border border-red-700"
              >
                <LogOut className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Çık</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Team Scores Bar (if team mode) */}
        {isTeamMode && teamScores && (
          <div className="px-4 pb-3">
            <div className="flex rounded-lg overflow-hidden text-sm font-medium">
              <div
                className={cn(
                  'flex-1 py-2 px-3 text-center transition-all',
                  leadingTeam === 'A'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-900/30 text-emerald-400'
                )}
              >
                <span className="opacity-70">Takım A:</span> {teamScores.teamA}
              </div>
              <div
                className={cn(
                  'flex-1 py-2 px-3 text-center transition-all',
                  leadingTeam === 'B'
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-900/30 text-blue-400'
                )}
              >
                <span className="opacity-70">Takım B:</span> {teamScores.teamB}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Scoreboard */}
      <div className="flex-1 p-4 overflow-auto">
        <div className="grid grid-cols-2 gap-3">
          {rankings.map(({ player, rank, isLeader, isLoser, scoreDiff }) => (
            <PlayerCard
              key={player.id}
              player={player}
              rank={rank}
              isLeader={isLeader}
              isLoser={isLoser && players.length > 1}
              scoreDiff={scoreDiff}
              previousScore={previousScores.get(player.id)}
              isTeamMode={isTeamMode}
            />
          ))}
        </div>

        {/* Quick Stats */}
        {stats && (
          <Card className="mt-4 p-4 bg-slate-800/30">
            <div className="flex items-center gap-2 mb-3">
              <Crown className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium text-slate-300">Özet</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Toplam El</span>
                <span className="text-white font-medium">{stats.totalRounds}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Puan Farkı</span>
                <span className="text-white font-medium">{stats.scoreDiff}</span>
              </div>
              {stats.mostWins && (
                <div className="col-span-2 flex justify-between pt-2 border-t border-slate-700">
                  <span className="text-slate-500">En Çok Kazanan</span>
                  <span className="text-emerald-400 font-medium">
                    {stats.mostWins.player.name} ({stats.mostWins.count} el)
                  </span>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* History Button */}
        <Button
          variant="secondary"
          className="w-full mt-4"
          onClick={() => setIsHistoryOpen(true)}
        >
          <History className="w-5 h-5 mr-2" />
          El Geçmişi
        </Button>
      </div>

      {/* FAB - New Round */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent">
        <Button
          variant="primary"
          size="xl"
          className="w-full shadow-2xl shadow-emerald-900/50"
          onClick={() => setIsInputModalOpen(true)}
        >
          <Plus className="w-6 h-6 mr-2" />
          Yeni El Gir
        </Button>
      </div>

      {/* Input Modal */}
      <InputModal
        isOpen={isInputModalOpen}
        onClose={() => setIsInputModalOpen(false)}
        onSuccess={handleRoundSuccess}
      />

      {/* History Modal */}
      <RoundHistory
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  )
}
