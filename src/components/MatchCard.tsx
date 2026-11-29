import { Link } from 'react-router-dom'
import type { EventWithTeams } from '../domain/types'
import { formatShortDate, formatTime } from '../lib/date'
import { eventPath } from '../lib/paths'
import { liveMinuteLabel } from '../lib/liveMinute'
import { TeamLogo } from './TeamLogo'
import { useFollowedEvents } from '../data/followed'
import { TrackMap } from './TrackMap'
import { flagOf } from '../lib/flags'

function Status({ e, showDate }: { e: EventWithTeams; showDate: boolean }) {
  if (e.status === 'live') {
    return <span className="font-semibold text-[var(--color-live)]">{e.session ? 'Live' : liveMinuteLabel(e.start_time)}</span>
  }
  const date = showDate && <span className="block text-xs">{formatShortDate(e.start_time)}</span>
  if (e.status === 'finished') return <span className="text-[var(--color-muted)]">{date}{showDate ? '' : 'Ende'}</span>
  if (e.status === 'postponed') return <span className="text-[var(--color-muted)]">{date}Verl.</span>
  if (e.status === 'cancelled') return <span className="text-[var(--color-muted)]">{date}Abges.</span>
  if (e.time_confirmed === false) {
    // Spieltag noch nicht terminiert: keine erfundene Uhrzeit zeigen
    return <span className="text-[var(--color-muted)]">{date}<span className="text-xs">offen</span></span>
  }
  return <span className="text-[var(--color-muted)]">{date}{formatTime(e.start_time)}</span>
}

function Row({ team, showScore, highlight }: { team: EventWithTeams['home']; showScore: boolean; highlight: boolean }) {
  if (!team) return <div className="h-7 text-[var(--color-muted)]">offen</div>
  return (
    <div className="flex h-7 items-center gap-2">
      <TeamLogo url={team.logo_url} name={team.short_name ?? team.name} />
      <span className={`flex-1 truncate ${highlight ? 'font-semibold' : ''}`}>{team.name}</span>
      {showScore && <span className="w-6 text-right font-semibold tabular-nums">{team.score ?? '-'}</span>}
    </div>
  )
}

interface Props {
  e: EventWithTeams
  showDate?: boolean
  showCompetition?: boolean
  highlightIds?: string[]
}

export const sessionLabel = (s?: string | null) => (s === 'sprint' ? 'Sprint' : s === 'race' ? 'Rennen' : '')
export const sportIcon: Record<string, string> = { formula1: '🏎️', motogp: '🏍️', darts: '🎯' }

// Rennen: Name des Grand Prix, Art (Rennen/Sprint) und nach dem Ziel die ersten drei
function RaceBody({ e, showCompetition, highlightIds }: { e: EventWithTeams; showCompetition: boolean; highlightIds: string[] }) {
  const [gp] = (e.round ?? '').split(' · ')
  return (
    <>
      {showCompetition && <div className="truncate text-[11px] text-[var(--color-muted)]">{e.competition.name}</div>}
      <div className="flex items-center gap-2">
        <span aria-hidden="true">{flagOf(e.venue) ?? sportIcon[e.sport_id ?? ''] ?? '🏁'}</span>
        <span className="flex-1 truncate font-medium">{gp || e.competition.name}</span>
        <span className="shrink-0 rounded bg-black/5 px-1.5 py-0.5 text-[11px] text-[var(--color-muted)] dark:bg-white/10">{sessionLabel(e.session)}</span>
      </div>
      {e.podium?.length ? (
        <div className="mt-0.5 truncate text-sm text-[var(--color-muted)]">
          {e.podium.map((p) => (
            <span key={p.id} className={highlightIds.includes(p.id) ? 'font-semibold text-[var(--color-text)]' : ''}>
              {p.position}. {p.short_name && p.short_name.length <= 4 && !p.short_name.startsWith('#') ? p.short_name : p.name.split(' ').at(-1)}{'  '}
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-0.5 truncate text-sm text-[var(--color-muted)]">{e.venue}</div>
      )}
    </>
  )
}

// Ein Spiel in der Liste. Tippen öffnet den Live-Ticker.
export function MatchCard({ e, showDate = false, showCompetition = false, highlightIds = [] }: Props) {
  const showScore = e.status === 'live' || e.status === 'finished'
  const followed = useFollowedEvents().isFollowed(e.id) && e.status !== 'finished'
  return (
    <Link to={eventPath(e.id)} className="flex min-h-[64px] items-center gap-3 px-4 py-2 active:bg-black/5 dark:active:bg-white/5">
      <div className="w-12 shrink-0 text-center text-sm">
        <Status e={e} showDate={showDate} />
        {followed && (
          <svg viewBox="0 0 24 24" className="mx-auto mt-0.5 h-3.5 w-3.5" fill="var(--color-accent)" stroke="var(--color-accent)" strokeWidth="1.8" strokeLinejoin="round" aria-label="Mitteilungen an">
            <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4a2 2 0 0 0 4 0" />
          </svg>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {e.session ? <RaceBody e={e} showCompetition={showCompetition} highlightIds={highlightIds} /> : <>
        {showCompetition && (
          <div className="truncate text-[11px] text-[var(--color-muted)]">
            {e.competition.name}{e.round ? ` · ${e.round}` : ''}
          </div>
        )}
        <Row team={e.home} showScore={showScore} highlight={!!e.home && highlightIds.includes(e.home.id)} />
        <Row team={e.away} showScore={showScore} highlight={!!e.away && highlightIds.includes(e.away.id)} />
        </>}
      </div>
      {e.session && <TrackMap venue={e.venue} className="h-11 w-11" strokeWidth={2} />}
    </Link>
  )
}
