import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Users, Settings, Play, User } from 'lucide-react'
import { Button, Input, Card, Toggle } from '../components/ui'
import { useGame } from '../context/GameContext'
import type { GameConfig } from '../types/database'
import { DEFAULT_CONFIG } from '../types/database'

type Step = 'players' | 'rules' | 'confirm'

interface PlayerInput {
  name: string
  error?: string
}

export default function SetupWizard() {
  const navigate = useNavigate()
  const { createGame, game, isLoading, error } = useGame()

  const [step, setStep] = useState<Step>('players')
  
  // Player names
  const [players, setPlayers] = useState<[PlayerInput, PlayerInput, PlayerInput, PlayerInput]>([
    { name: '' },
    { name: '' },
    { name: '' },
    { name: '' },
  ])

  // Game config
  const [config, setConfig] = useState<Partial<GameConfig>>({
    penalty_default: DEFAULT_CONFIG.penalty_default,
    penalty_extra: DEFAULT_CONFIG.penalty_extra,
    is_team_mode: false,
  })

  // Track if we're creating a game
  const [isCreating, setIsCreating] = useState(false)

  // Redirect when game is created
  useEffect(() => {
    if (game && isCreating) {
      // Game created successfully, navigate to dashboard
      navigate(`/game/${game.id}`, { replace: true })
    }
  }, [game, isCreating, navigate])

  // Update player name
  const updatePlayer = (index: number, name: string) => {
    const newPlayers = [...players] as [PlayerInput, PlayerInput, PlayerInput, PlayerInput]
    newPlayers[index] = { name, error: undefined }
    setPlayers(newPlayers)
  }

  // Validate players step
  const validatePlayers = (): boolean => {
    const newPlayers = [...players] as [PlayerInput, PlayerInput, PlayerInput, PlayerInput]
    let valid = true

    for (let i = 0; i < 4; i++) {
      const name = players[i].name.trim()
      if (!name) {
        newPlayers[i] = { ...newPlayers[i], error: 'İsim gerekli' }
        valid = false
      } else if (name.length > 20) {
        newPlayers[i] = { ...newPlayers[i], error: 'Maksimum 20 karakter' }
        valid = false
      }
    }

    // Check duplicates
    const names = players.map((p) => p.name.trim().toLowerCase()).filter(Boolean)
    const uniqueNames = new Set(names)
    if (names.length !== uniqueNames.size) {
      // Find duplicates and mark them
      const seen = new Set<string>()
      for (let i = 0; i < 4; i++) {
        const name = players[i].name.trim().toLowerCase()
        if (name && seen.has(name)) {
          newPlayers[i] = { ...newPlayers[i], error: 'Aynı isim kullanılamaz' }
          valid = false
        }
        seen.add(name)
      }
    }

    setPlayers(newPlayers)
    return valid
  }

  // Handle next step
  const handleNext = () => {
    if (step === 'players') {
      if (validatePlayers()) {
        setStep('rules')
      }
    } else if (step === 'rules') {
      setStep('confirm')
    }
  }

  // Handle previous step
  const handlePrev = () => {
    if (step === 'rules') {
      setStep('players')
    } else if (step === 'confirm') {
      setStep('rules')
    }
  }

  // Create game and navigate
  const handleCreateGame = async () => {
    const playerNames = players.map((p) => p.name.trim()) as [string, string, string, string]
    
    setIsCreating(true)
    try {
      await createGame(playerNames, config)
      // Navigation will happen in useEffect when game state updates
    } catch {
      setIsCreating(false)
      // Error is handled by context
    }
  }

  // Player position labels
  const positionLabels = config.is_team_mode 
    ? ['Takım A - Oyuncu 1', 'Takım B - Oyuncu 1', 'Takım A - Oyuncu 2', 'Takım B - Oyuncu 2']
    : ['Oyuncu 1', 'Oyuncu 2', 'Oyuncu 3', 'Oyuncu 4']

  return (
    <div className="min-h-screen flex flex-col p-4 safe-bottom">
      {/* Header */}
      <header className="flex items-center gap-4 mb-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={step === 'players' ? () => navigate('/') : handlePrev}
          disabled={isLoading}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-white">Yeni Oyun</h1>
          <p className="text-sm text-slate-400">
            {step === 'players' && 'Oyuncu İsimleri'}
            {step === 'rules' && 'Oyun Kuralları'}
            {step === 'confirm' && 'Onay'}
          </p>
        </div>
        {/* Step indicator */}
        <div className="flex gap-1.5">
          {['players', 'rules', 'confirm'].map((s, i) => (
            <div
              key={s}
              className={`w-2 h-2 rounded-full transition-colors ${
                step === s ? 'bg-emerald-400' : i < ['players', 'rules', 'confirm'].indexOf(step) ? 'bg-emerald-600' : 'bg-slate-700'
              }`}
            />
          ))}
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {/* Step 1: Players */}
        {step === 'players' && (
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-3 mb-5">
                <Users className="w-6 h-6 text-emerald-400" />
                <h2 className="text-lg font-semibold text-white">Oyuncu İsimleri</h2>
              </div>
              
              <div className="space-y-4">
                {players.map((player, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center mt-1 shrink-0">
                      <User className="w-5 h-5 text-slate-400" />
                    </div>
                    <Input
                      label={positionLabels[index]}
                      value={player.name}
                      onChange={(e) => updatePlayer(index, e.target.value)}
                      placeholder={`İsim girin...`}
                      error={player.error}
                      maxLength={20}
                    />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Step 2: Rules */}
        {step === 'rules' && (
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-3 mb-5">
                <Settings className="w-6 h-6 text-emerald-400" />
                <h2 className="text-lg font-semibold text-white">Oyun Kuralları</h2>
              </div>

              <div className="space-y-6">
                {/* Penalty Default */}
                <Input
                  label="Açmama Cezası"
                  type="number"
                  value={config.penalty_default || ''}
                  onChange={(e) => setConfig({ ...config, penalty_default: parseInt(e.target.value) || 0 })}
                  hint="Açamayan oyuncuya verilen puan (varsayılan: 202)"
                />

                {/* Penalty Extra */}
                <Input
                  label="Ekstra Ceza Puanı"
                  type="number"
                  value={config.penalty_extra || ''}
                  onChange={(e) => setConfig({ ...config, penalty_extra: parseInt(e.target.value) || 0 })}
                  hint="Yanlış hamle vb. durumlar için ceza (varsayılan: 101)"
                />

                {/* Team Mode */}
                <div className="flex items-center justify-between py-3 border-t border-slate-700">
                  <div>
                    <p className="font-medium text-white">Eşli Mod</p>
                    <p className="text-sm text-slate-400">0-2 ve 1-3 takım olur</p>
                  </div>
                  <Toggle
                    checked={config.is_team_mode || false}
                    onChange={(checked) => setConfig({ ...config, is_team_mode: checked })}
                    size="lg"
                  />
                </div>
              </div>
            </Card>

            {/* Rules Info */}
            <Card className="p-4 bg-slate-800/30">
              <p className="text-sm text-slate-400">
                <span className="text-emerald-400 font-semibold">Siler Değerleri:</span><br />
                Normal: -101 | Okey Attı: -202<br />
                Elden: -202 | Elden+Okey: -404
              </p>
            </Card>
          </div>
        )}

        {/* Step 3: Confirm */}
        {step === 'confirm' && (
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-3 mb-5">
                <Play className="w-6 h-6 text-emerald-400" />
                <h2 className="text-lg font-semibold text-white">Oyun Özeti</h2>
              </div>

              {/* Players Summary */}
              <div className="mb-6">
                <p className="text-sm text-slate-400 mb-3">Oyuncular</p>
                <div className="grid grid-cols-2 gap-2">
                  {players.map((player, index) => (
                    <div 
                      key={index}
                      className={`p-3 rounded-lg ${
                        config.is_team_mode 
                          ? index % 2 === 0 ? 'bg-emerald-900/30' : 'bg-blue-900/30'
                          : 'bg-slate-800/50'
                      }`}
                    >
                      <p className="text-xs text-slate-400">{positionLabels[index]}</p>
                      <p className="font-semibold text-white truncate">{player.name}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rules Summary */}
              <div>
                <p className="text-sm text-slate-400 mb-3">Kurallar</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Açmama Cezası</span>
                    <span className="text-white font-medium">{config.penalty_default} puan</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ekstra Ceza</span>
                    <span className="text-white font-medium">{config.penalty_extra} puan</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mod</span>
                    <span className="text-white font-medium">
                      {config.is_team_mode ? 'Eşli' : 'Bireysel'}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Error */}
            {error && (
              <Card className="p-4 bg-red-900/30 border-red-700">
                <p className="text-red-400 text-sm">{error}</p>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <footer className="pt-4 mt-4 border-t border-slate-800">
        {step !== 'confirm' ? (
          <Button
            variant="primary"
            size="xl"
            className="w-full"
            onClick={handleNext}
          >
            Devam Et
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        ) : (
          <Button
            variant="primary"
            size="xl"
            className="w-full"
            onClick={handleCreateGame}
            isLoading={isLoading}
            disabled={isLoading}
          >
            <Play className="w-5 h-5 mr-2" />
            Oyunu Başlat
          </Button>
        )}
      </footer>
    </div>
  )
}
