import type { EventWithTeams } from '../domain/types'
import { formatTime } from '../lib/date'
import { TeamLogo } from './TeamLogo'

function Status({ e }: { e: EventWithTeams }) {
  if (e.status === 'live') {
    return <span className="font-semibold text-[var(--color-live)]">{e.minute ?? ''}'</span>
  }
  if (e.status === 'finished') return <span className="text-[var(--color-muted)]">Ende</span>
  if (e.status === 'postponed') return <span className="text-[var(--color-muted)]">Verl.</span>
  if (e.status === 'cancelled') return <span className="text-[var(--color-muted)]">Abges.</span>
  return <span className="text-[var(--color-muted)]">{formatTime(e.start_time)}</span>
}

function Row({ team, showScore }: { team: EventWithTeams['home']; showScore: boolean }) {
  if (!team) return <div className="h-7 text-[var(--color-muted)]">offen</div>
  return (
    <div className="flex h-7 items-center gap-2">
      <TeamLogo url={team.logo_url} name={team.short_name ?? team.name} />
      <span className="flex-1 truncate">{team.name}</span>
      {showScore && <span className="w-6 text-right font-semibold tabular-nums">{team.score ?? '-'}</span>}
    </div>
  )
}

export function MatchCard({ e }: { e: EventWithTeams }) {
  const showScore = e.status === 'live' || e.status === 'finished'
  return (
    <div className="flex min-h-[64px] items-center gap-3 px-4 py-2">
      <div className="w-12 shrink-0 text-center text-sm">
        <Status e={e} />
      </div>
      <div className="flex-1">
        <Row team={e.home} showScore={showScore} />
        <Row team={e.away} showScore={showScore} />
      </div>
    </div>
  )
}
