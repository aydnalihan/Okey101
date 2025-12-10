import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, LogIn } from 'lucide-react'
import { Button, Input, Card } from '../components/ui'
import { useGame } from '../context/GameContext'

export default function JoinGame() {
  const navigate = useNavigate()
  const { game, joinGame, isLoading, error, clearError } = useGame()
  
  const [code, setCode] = useState('')
  const [localError, setLocalError] = useState('')
  const [isJoining, setIsJoining] = useState(false)

  // Redirect when game is loaded after successful join
  useEffect(() => {
    if (game && isJoining) {
      navigate(`/game/${game.id}`, { replace: true })
    }
  }, [game, isJoining, navigate])

  const handleCodeChange = (value: string) => {
    // Sadece harf ve rakam, max 6 karakter
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
    setCode(cleaned)
    setLocalError('')
    if (error) clearError()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (code.length !== 6) {
      setLocalError('Erişim kodu 6 karakter olmalıdır')
      return
    }

    setIsJoining(true)
    setLocalError('')

    try {
      await joinGame(code)
      // Navigation will happen in useEffect when game state updates
    } catch {
      setIsJoining(false)
      // Error is handled by context
    }
  }

  return (
    <div className="min-h-screen flex flex-col p-4">
      {/* Header */}
      <header className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-xl font-bold text-white">Oyuna Katıl</h1>
      </header>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center">
        <Card className="w-full max-w-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="text-center mb-6">
              <LogIn className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <p className="text-slate-400">
                Oyun sahibinden aldığınız 6 haneli kodu girin
              </p>
            </div>

            <Input
              label="Erişim Kodu"
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              placeholder="ABC123"
              className="text-center text-2xl tracking-widest font-mono"
              maxLength={6}
              autoComplete="off"
              autoFocus
              error={localError || error || undefined}
            />

            <Button
              type="submit"
              variant="primary"
              size="xl"
              className="w-full"
              isLoading={isLoading || isJoining}
              disabled={code.length !== 6 || isLoading}
            >
              Katıl
            </Button>

            {/* Help text */}
            <p className="text-xs text-slate-500 text-center">
              Kod, oyunu oluşturan kişinin ekranında görünür
            </p>
          </form>
        </Card>
      </div>
    </div>
  )
}
