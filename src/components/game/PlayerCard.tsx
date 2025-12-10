import { Trophy, TrendingDown, TrendingUp } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Player } from '../../types/database'

interface PlayerCardProps {
  player: Player
  rank: number
  isLeader: boolean
  isLoser: boolean
  scoreDiff: number
  previousScore?: number
  isTeamMode?: boolean
  onClick?: () => void
}

export function PlayerCard({
  player,
  rank,
  isLeader,
  isLoser,
  scoreDiff,
  previousScore,
  isTeamMode,
  onClick,
}: PlayerCardProps) {
  // Calculate score change since last round
  const scoreChange = previousScore !== undefined ? player.total_score - previousScore : null

  // Team colors for team mode
  const teamColor = isTeamMode
    ? player.position % 2 === 0
      ? 'border-emerald-600/50'
      : 'border-blue-600/50'
    : ''

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'relative w-full p-4 rounded-2xl text-left transition-all duration-300',
        'bg-slate-900/50 backdrop-blur-sm border',
        // Default border
        !isLeader && !isLoser && 'border-slate-700/50',
        // Leader styling
        isLeader && 'border-emerald-500/70 glow-green',
        // Loser styling
        isLoser && 'border-red-500/70 glow-red',
        // Team mode border
        isTeamMode && teamColor,
        // Interactive
        onClick && 'cursor-pointer hover:bg-slate-800/50 active:scale-98',
        !onClick && 'cursor-default'
      )}
    >
      {/* Rank Badge */}
      <div
        className={cn(
          'absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-lg',
          rank === 1 && 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white',
          rank === 2 && 'bg-gradient-to-br from-slate-400 to-slate-600 text-white',
          rank === 3 && 'bg-gradient-to-br from-amber-500 to-amber-700 text-white',
          rank === 4 && 'bg-gradient-to-br from-red-500 to-red-700 text-white'
        )}
      >
        {rank}
      </div>

      {/* Player Name */}
      <div className="flex items-center gap-2 mb-2">
        {isLeader && <Trophy className="w-4 h-4 text-emerald-400" />}
        <p
          className={cn(
            'font-medium truncate',
            isLeader && 'text-emerald-300',
            isLoser && 'text-red-300',
            !isLeader && !isLoser && 'text-slate-300'
          )}
        >
          {player.name}
        </p>
      </div>

      {/* Score */}
      <div className="flex items-end justify-between">
        <p
          className={cn(
            'text-4xl font-bold tabular-nums',
            isLeader && 'text-emerald-400',
            isLoser && 'text-red-400',
            !isLeader && !isLoser && 'text-white'
          )}
        >
          {player.total_score}
        </p>

        {/* Score Change Indicator */}
        {scoreChange !== null && scoreChange !== 0 && (
          <div
            className={cn(
              'flex items-center gap-1 text-sm font-medium px-2 py-1 rounded-lg',
              scoreChange > 0 && 'bg-red-900/50 text-red-400',
              scoreChange < 0 && 'bg-emerald-900/50 text-emerald-400'
            )}
          >
            {scoreChange > 0 ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            <span>{scoreChange > 0 ? '+' : ''}{scoreChange}</span>
          </div>
        )}
      </div>

      {/* Score Difference from Leader */}
      {!isLeader && scoreDiff > 0 && (
        <p className="text-xs text-slate-500 mt-2">
          Liderden {scoreDiff} puan geride
        </p>
      )}

      {/* Team Mode Indicator */}
      {isTeamMode && (
        <div
          className={cn(
            'absolute top-3 left-3 w-2 h-2 rounded-full',
            player.position % 2 === 0 ? 'bg-emerald-500' : 'bg-blue-500'
          )}
        />
      )}
    </button>
  )
}

