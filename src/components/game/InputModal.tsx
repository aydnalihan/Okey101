import { useState, useEffect } from 'react'
import { X, Trophy, Check, AlertCircle, Plus, Minus, Users, Layers } from 'lucide-react'
import { Button, Input, Toggle, Card } from '../ui'
import { cn } from '../../lib/utils'
import { useRoundInput, useGameConfig } from '../../hooks/useGame'
import { useGame } from '../../context/GameContext'
import type { WinType } from '../../types/database'
import { WIN_TYPE_LABELS } from '../../types/database'
import type { RoundOutcome } from '../../hooks/useRoundInput'

interface InputModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

type Step = 'outcome' | 'winner' | 'winType' | 'scores' | 'confirm'

export function InputModal({ isOpen, onClose, onSuccess }: InputModalProps) {
  const { players } = useGame()
  const { penaltyDefault, penaltyExtra } = useGameConfig()
  const {
    outcome,
    winnerId,
    winType,
    playerInputs,
    winner,
    otherPlayers,
    preview,
    setOutcome,
    setWinner,
    setWinType,
    updatePlayerInput,
    initializeAllInputs,
    resetInputs,
    submitRound,
    isSubmitting,
    error,
  } = useRoundInput()

  const [step, setStep] = useState<Step>('outcome')

  // Reset when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      resetInputs()
      setStep('outcome')
    }
  }, [isOpen, resetInputs])

  // Handle outcome selection
  const handleSelectOutcome = (selectedOutcome: RoundOutcome) => {
    setOutcome(selectedOutcome)
    if (selectedOutcome === 'deck_empty') {
      // Initialize inputs for all players
      initializeAllInputs()
      setStep('scores')
    } else {
      setStep('winner')
    }
  }

  // Handle winner selection
  const handleSelectWinner = (playerId: string) => {
    setWinner(playerId)
    setStep('winType')
  }

  // Handle win type selection
  const handleSelectWinType = (type: WinType) => {
    setWinType(type)
    // Initialize inputs for other players
    players.forEach((player) => {
      if (player.id !== winnerId) {
        updatePlayerInput(player.id, {
          playerId: player.id,
          didOpen: true,
          tilePoints: 0,
          extraPenalty: 0,
        })
      }
    })
    setStep('scores')
  }

  // Handle submit
  const handleSubmit = async () => {
    const success = await submitRound()
    if (success) {
      onSuccess?.()
      onClose()
    }
  }

  // Get step title
  const getStepTitle = () => {
    switch (step) {
      case 'outcome': return 'El Nasıl Bitti?'
      case 'winner': return 'Kazananı Seç'
      case 'winType': return 'Nasıl Bitti?'
      case 'scores': return 'Puanları Gir'
      case 'confirm': return 'Onayla'
      default: return ''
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
          'relative w-full max-w-lg max-h-[90vh] overflow-auto',
          'bg-slate-900 rounded-t-3xl sm:rounded-3xl',
          'border border-slate-700 shadow-2xl',
          'animate-slide-up'
        )}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/95 backdrop-blur-sm">
          <div>
            <h2 className="text-xl font-bold text-white">Yeni El</h2>
            <p className="text-sm text-slate-400">{getStepTitle()}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Step 1: Outcome Selection */}
          {step === 'outcome' && (
            <div className="space-y-3">
              <p className="text-slate-400 text-center mb-6">
                Bu el nasıl sonuçlandı?
              </p>
              
              <button
                onClick={() => handleSelectOutcome('someone_finished')}
                className={cn(
                  'w-full p-5 rounded-xl border-2 transition-all text-left',
                  'hover:border-emerald-500 hover:bg-emerald-900/20',
                  outcome === 'someone_finished'
                    ? 'border-emerald-500 bg-emerald-900/30'
                    : 'border-slate-700 bg-slate-800/50'
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-900/50 flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-white text-lg">Biri Bitti</p>
                    <p className="text-sm text-slate-400">
                      Bir oyuncu elini bitirdi, siler alacak
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleSelectOutcome('deck_empty')}
                className={cn(
                  'w-full p-5 rounded-xl border-2 transition-all text-left',
                  'hover:border-amber-500 hover:bg-amber-900/20',
                  outcome === 'deck_empty'
                    ? 'border-amber-500 bg-amber-900/30'
                    : 'border-slate-700 bg-slate-800/50'
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-amber-900/50 flex items-center justify-center">
                    <Layers className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-white text-lg">Taş Bitti</p>
                    <p className="text-sm text-slate-400">
                      Deste bitti, kimse siler almaz
                    </p>
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Step 2: Winner Selection (only for someone_finished) */}
          {step === 'winner' && outcome === 'someone_finished' && (
            <div className="space-y-3">
              <p className="text-slate-400 text-center mb-4">
                Bu eli kim kazandı?
              </p>
              <div className="grid grid-cols-2 gap-3">
                {players.map((player) => (
                  <button
                    key={player.id}
                    onClick={() => handleSelectWinner(player.id)}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all',
                      'hover:border-emerald-500 hover:bg-emerald-900/20',
                      winnerId === player.id
                        ? 'border-emerald-500 bg-emerald-900/30'
                        : 'border-slate-700 bg-slate-800/50'
                    )}
                  >
                    <Trophy className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                    <p className="font-semibold text-white truncate">
                      {player.name}
                    </p>
                    <p className="text-sm text-slate-400">
                      {player.total_score} puan
                    </p>
                  </button>
                ))}
              </div>
              {/* Back button */}
              <Button
                variant="ghost"
                className="w-full mt-4"
                onClick={() => setStep('outcome')}
              >
                Geri
              </Button>
            </div>
          )}

          {/* Step 3: Win Type Selection (only for someone_finished) */}
          {step === 'winType' && winner && outcome === 'someone_finished' && (
            <div className="space-y-3">
              <div className="text-center mb-4">
                <p className="text-emerald-400 font-semibold">{winner.name}</p>
                <p className="text-slate-400">Nasıl bitirdi?</p>
              </div>
              <div className="space-y-2">
                {(Object.keys(WIN_TYPE_LABELS) as WinType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => handleSelectWinType(type)}
                    className={cn(
                      'w-full p-4 rounded-xl border-2 transition-all text-left',
                      'hover:border-emerald-500 hover:bg-emerald-900/20',
                      winType === type
                        ? 'border-emerald-500 bg-emerald-900/30'
                        : 'border-slate-700 bg-slate-800/50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-white">
                          {WIN_TYPE_LABELS[type]}
                        </p>
                        <p className="text-sm text-slate-400">
                          {type === 'normal' && 'Siler: -101'}
                          {type === 'okey' && 'Siler: -202 (2x)'}
                          {type === 'elden' && 'Siler: -202 (2x)'}
                          {type === 'elden_okey' && 'Siler: -404 (4x)'}
                        </p>
                      </div>
                      {winType === type && (
                        <Check className="w-5 h-5 text-emerald-400" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
              {/* Back button */}
              <Button
                variant="ghost"
                className="w-full mt-4"
                onClick={() => setStep('winner')}
              >
                Geri
              </Button>
            </div>
          )}

          {/* Step 4: Score Entry */}
          {step === 'scores' && (
            <div className="space-y-4">
              <div className="text-center mb-4">
                {outcome === 'someone_finished' && winner ? (
                  <>
                    <p className="text-emerald-400 font-semibold">
                      {winner.name} - {WIN_TYPE_LABELS[winType]}
                    </p>
                    <p className="text-slate-400">Diğer oyuncuların puanları</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-center gap-2 text-amber-400 font-semibold">
                      <Layers className="w-5 h-5" />
                      <span>Taş Bitti</span>
                    </div>
                    <p className="text-slate-400">Herkesin kalan taş puanı</p>
                  </>
                )}
              </div>

              {/* Player inputs */}
              {(outcome === 'deck_empty' ? players : otherPlayers).map((player) => {
                const input = playerInputs.get(player.id)
                const didOpen = input?.didOpen ?? true
                const tilePoints = input?.tilePoints ?? 0
                const extraPenalty = input?.extraPenalty ?? 0

                return (
                  <Card key={player.id} className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-semibold text-white">{player.name}</p>
                      <Toggle
                        checked={didOpen}
                        onChange={(checked) =>
                          updatePlayerInput(player.id, {
                            didOpen: checked,
                            tilePoints: checked ? 0 : 0,
                          })
                        }
                        label={didOpen ? 'Açtı' : 'Açmadı'}
                        size="sm"
                      />
                    </div>

                    {didOpen ? (
                      // Opened - Enter tile points
                      <div className="space-y-3">
                        <Input
                          type="number"
                          label="Kalan Taş Puanı"
                          value={tilePoints || ''}
                          onChange={(e) =>
                            updatePlayerInput(player.id, {
                              tilePoints: parseInt(e.target.value) || 0,
                            })
                          }
                          placeholder="0"
                          min={0}
                          max={500}
                        />
                        
                        {/* Extra Penalty */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-400">Ekstra Ceza</span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                updatePlayerInput(player.id, {
                                  extraPenalty: Math.max(0, extraPenalty - penaltyExtra),
                                })
                              }
                              disabled={extraPenalty === 0}
                              className={cn(
                                'p-2 rounded-lg transition-colors',
                                extraPenalty > 0
                                  ? 'bg-slate-700 hover:bg-slate-600 text-white'
                                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                              )}
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-16 text-center font-mono text-white">
                              +{extraPenalty}
                            </span>
                            <button
                              onClick={() =>
                                updatePlayerInput(player.id, {
                                  extraPenalty: extraPenalty + penaltyExtra,
                                })
                              }
                              className="p-2 rounded-lg bg-red-900/50 hover:bg-red-800/50 text-red-400 transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Total Preview */}
                        <div className="flex justify-between pt-2 border-t border-slate-700">
                          <span className="text-slate-400">Toplam</span>
                          <span className="font-bold text-red-400">
                            +{tilePoints + extraPenalty}
                          </span>
                        </div>
                      </div>
                    ) : (
                      // Did not open - Auto penalty
                      <div className="bg-red-900/30 rounded-lg p-3 border border-red-800/50">
                        <div className="flex items-center gap-2 text-red-400">
                          <AlertCircle className="w-4 h-4" />
                          <span className="font-semibold">Açmadı Cezası</span>
                        </div>
                        <p className="text-2xl font-bold text-red-400 mt-1">
                          +{penaltyDefault}
                        </p>
                      </div>
                    )}
                  </Card>
                )
              })}

              {/* Navigation */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="ghost"
                  className="flex-1"
                  onClick={() => {
                    if (outcome === 'deck_empty') {
                      setStep('outcome')
                    } else {
                      setStep('winType')
                    }
                  }}
                >
                  Geri
                </Button>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => setStep('confirm')}
                >
                  Devam
                </Button>
              </div>
            </div>
          )}

          {/* Step 5: Confirm */}
          {step === 'confirm' && preview && (
            <div className="space-y-4">
              <div className="text-center mb-4">
                {outcome === 'someone_finished' && winner ? (
                  <>
                    <Trophy className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                    <p className="text-emerald-400 font-semibold text-lg">
                      {winner.name} Kazandı!
                    </p>
                    <p className="text-slate-400">{WIN_TYPE_LABELS[winType]}</p>
                  </>
                ) : (
                  <>
                    <Layers className="w-10 h-10 text-amber-400 mx-auto mb-2" />
                    <p className="text-amber-400 font-semibold text-lg">
                      Taş Bitti
                    </p>
                    <p className="text-slate-400">Kimse siler almıyor</p>
                  </>
                )}
              </div>

              {/* Score Summary */}
              <Card className="p-4 divide-y divide-slate-700">
                {preview.scores.map((score) => {
                  const isWinner = score.isWinner
                  const isLowest = score.isLowestInDeckEmpty
                  return (
                    <div
                      key={score.playerId}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        {isWinner && (
                          <Trophy className="w-4 h-4 text-emerald-400" />
                        )}
                        {isLowest && !isWinner && (
                          <Users className="w-4 h-4 text-amber-400" />
                        )}
                        <span
                          className={cn(
                            'font-medium',
                            isWinner ? 'text-emerald-400' : 
                            isLowest ? 'text-amber-400' : 'text-white'
                          )}
                        >
                          {score.playerName}
                          {isLowest && !isWinner && (
                            <span className="text-xs text-slate-500 ml-1">(en az)</span>
                          )}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'font-bold text-lg tabular-nums',
                          score.value < 0
                            ? 'text-emerald-400'
                            : score.value > 0
                            ? 'text-red-400'
                            : 'text-slate-400'
                        )}
                      >
                        {score.value > 0 ? '+' : ''}
                        {score.value}
                      </span>
                    </div>
                  )
                })}
              </Card>

              {/* Deck Empty Info */}
              {outcome === 'deck_empty' && (
                <Card className="p-3 bg-amber-900/20 border-amber-800/50">
                  <p className="text-sm text-amber-300">
                    ℹ️ Taş bittiği için kimse siler almıyor. Herkes sadece kalan taş puanını alıyor.
                  </p>
                </Card>
              )}

              {/* Error */}
              {error && (
                <div className="p-3 rounded-lg bg-red-900/30 border border-red-800">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="ghost"
                  className="flex-1"
                  onClick={() => setStep('scores')}
                  disabled={isSubmitting}
                >
                  Geri
                </Button>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={handleSubmit}
                  isLoading={isSubmitting}
                >
                  Kaydet
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Safe area bottom padding */}
        <div className="h-6 safe-bottom" />
      </div>
    </div>
  )
}
