import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Plus, Users, Dices, Trash2 } from 'lucide-react'
import { Button } from '../components/ui'
import { useGame } from '../context/GameContext'
import { getGameFromStorage, clearGameFromStorage } from '../lib/supabase'

export default function Landing() {
  const navigate = useNavigate()
  const { game, isLoading, leaveGame } = useGame()
  const [hasStoredGame, setHasStoredGame] = useState(false)

  // Check localStorage on mount
  useEffect(() => {
    const storedGameId = getGameFromStorage()
    setHasStoredGame(!!storedGameId)
  }, [])

  // Only redirect if we have a loaded game AND we're not trying to leave
  useEffect(() => {
    if (game && !isLoading) {
      navigate(`/game/${game.id}`)
    }
  }, [game, isLoading, navigate])

  // Force clear all game data
  const handleForceLeave = () => {
    clearGameFromStorage()
    leaveGame()
    setHasStoredGame(false)
    // Force reload to completely reset state
    window.location.href = '/'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Dices className="w-16 h-16 text-emerald-400 animate-bounce mx-auto mb-4" />
          <p className="text-slate-400">Yükleniyor...</p>
          
          {/* Emergency exit button while loading */}
          <button
            onClick={handleForceLeave}
            className="mt-6 text-sm text-slate-500 hover:text-red-400 transition-colors"
          >
            Takıldıysanız buraya tıklayın
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        {/* Logo / Title */}
        <div className="text-center mb-12">
          <div className="relative inline-block mb-4">
            <Dices className="w-20 h-20 text-emerald-400" />
            <div className="absolute -inset-4 bg-emerald-500/20 rounded-full blur-xl -z-10" />
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-2">
            101 Okey
          </h1>
          <p className="text-xl text-emerald-400 font-semibold">
            Asistanı
          </p>
          <p className="text-slate-400 mt-3 max-w-xs mx-auto">
            Dijital skor takibi ile oyunun tadını çıkarın!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="w-full max-w-sm space-y-4">
          <Button
            variant="primary"
            size="xl"
            className="w-full"
            onClick={() => navigate('/setup')}
          >
            <Plus className="w-6 h-6 mr-2" />
            Yeni Oyun Başlat
          </Button>

          <Button
            variant="secondary"
            size="xl"
            className="w-full"
            onClick={() => navigate('/join')}
          >
            <Users className="w-6 h-6 mr-2" />
            Oyuna Katıl
          </Button>

          {/* Show clear button if there's a stored game */}
          {hasStoredGame && (
            <Button
              variant="ghost"
              size="md"
              className="w-full text-red-400 hover:text-red-300 hover:bg-red-900/20"
              onClick={handleForceLeave}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Önceki Oyunu Temizle
            </Button>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="p-6 text-center">
        <p className="text-slate-600 text-sm">
          Tüm cihazlarda anlık senkronizasyon
        </p>
      </footer>
    </div>
  )
}
