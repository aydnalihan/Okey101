import { Routes, Route, Navigate } from 'react-router-dom'
import { GameProvider, useGame } from './context/GameContext'

// Pages
import Landing from './pages/Landing'
import SetupWizard from './pages/SetupWizard'
import Dashboard from './pages/Dashboard'
import JoinGame from './pages/JoinGame'

function App() {
  return (
    <GameProvider>
      <div className="min-h-screen felt-bg">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/setup" element={<SetupWizard />} />
          <Route path="/game/:gameId" element={<Dashboard />} />
          <Route path="/join" element={<JoinGame />} />
          {/* Redirect for active game */}
          <Route path="/game" element={<GameRedirect />} />
          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </GameProvider>
  )
}

// Redirect to current game if exists
function GameRedirect() {
  const { game } = useGame()
  
  if (game) {
    return <Navigate to={`/game/${game.id}`} replace />
  }
  
  return <Navigate to="/" replace />
}

export default App
