import { X, Trophy, Undo2 } from 'lucide-react'
import { Button, Card } from '../ui'
import { cn } from '../../lib/utils'
import { useGame } from '../../context/GameContext'
import { useRoundHistory } from '../../hooks/useGame'
import { WIN_TYPE_LABELS } from '../../types/database'

interface RoundHistoryProps {
  isOpen: boolean
  onClose: () => void
}

export function RoundHistory({ isOpen, onClose }: RoundHistoryProps) {
  const { players, undoLastRound, isLoading } = useGame()
  const { history, totalRounds } = useRoundHistory()

  const handleUndo = async () => {
    if (confirm('Son eli geri almak istediğinize emin misiniz?')) {
      try {
        await undoLastRound()
      } catch {
        // Error handled by context
      }
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={cn(
          'relative w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col',
          'bg-slate-900 rounded-t-3xl sm:rounded-3xl',
          'border border-slate-700 shadow-2xl',
          'animate-slide-up'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">El Geçmişi</h2>
            <p className="text-sm text-slate-400">Toplam {totalRounds} el</p>
          </div>
          <div className="flex items-center gap-2">
            {totalRounds > 0 && (
              <Button
                variant="danger"
                size="sm"
                onClick={handleUndo}
                disabled={isLoading}
              >
                <Undo2 className="w-4 h-4 mr-1" />
                Geri Al
              </Button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4">
          {history.length === 0 ? (
            <div className="text-center py-12">
              <Trophy className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <p className="text-slate-500">Henüz el oynanmadı</p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((round, index) => {
                const winner = players.find((p) => p.id === round.winner_id)
                const isLatest = index === 0

                return (
                  <Card
                    key={round.id}
                    className={cn(
                      'p-4',
                      isLatest && 'border-emerald-700/50 bg-emerald-900/10'
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-500 font-mono">
                          #{round.round_number}
                        </span>
                        {isLatest && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-900/50 text-emerald-400">
                            Son
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">
                        {WIN_TYPE_LABELS[round.win_type]}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-emerald-400" />
                      <span className="font-semibold text-emerald-400">
                        {winner?.name || 'Bilinmeyen'}
                      </span>
                      <span className="text-slate-500">kazandı</span>
                    </div>

                    {/* Round scores preview - would need scores in round data */}
                    <div className="mt-3 pt-3 border-t border-slate-700/50">
                      <div className="flex flex-wrap gap-2">
                        {players.map((player) => {
                          const isRoundWinner = player.id === round.winner_id
                          return (
                            <div
                              key={player.id}
                              className={cn(
                                'text-xs px-2 py-1 rounded-md',
                                isRoundWinner
                                  ? 'bg-emerald-900/50 text-emerald-400'
                                  : 'bg-slate-800 text-slate-400'
                              )}
                            >
                              {player.name}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>

        {/* Safe area */}
        <div className="h-6 safe-bottom" />
      </div>
    </div>
  )
}

