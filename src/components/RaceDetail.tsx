import { Link } from 'react-router-dom'
import type { EventWithTeams, RaceResult } from '../domain/types'
import { useRaceResults } from '../data/queries'
import { teamPath } from '../lib/paths'
import { Hint } from './EventSection'
import { sessionLabel, sportIcon } from './MatchCard'
import { flagOf } from '../lib/flags'
import { TrackMap, useTrackLength } from './TrackMap'

const dateTime = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

// Ausfallgründe kurz auf Deutsch
function statusDe(r: RaceResult): string {
  const s = r.details?.status ?? ''
  if (/^\+\d+ Laps?$/.test(s)) return s.replace('Laps', 'Runden').replace('Lap', 'Runde')
  if (s === 'Lapped') return '+1 Runde'
  if (/Disqualified/i.test(s)) return 'Disq.'
  if (/Did not start|DNS/i.test(s)) return 'Nicht gestartet'
  if (s && s !== 'Finished' && s !== 'INSTND' && r.position == null) return 'Ausfall'
  return ''
}

function ResultRow({ r, leader, highlight }: { r: RaceResult; leader: boolean; highlight: boolean }) {
  const time = leader ? r.details?.time : r.details?.gap ?? (r.details?.time ? (r.details.time.startsWith('+') ? r.details.time : `+${r.details.time}`) : null)
  const extra = statusDe(r)
  const medal = r.position && r.position <= 3 ? ['🥇', '🥈', '🥉'][r.position - 1] : null
  return (
    <li>
      <Link to={teamPath(r.team_id)} className="flex min-h-[52px] items-center gap-3 px-4 py-1.5 active:bg-black/5 dark:active:bg-white/5">
        <span className="w-7 shrink-0 text-center font-semibold tabular-nums">{medal ?? r.position ?? '–'}</span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate ${highlight ? 'font-semibold' : 'font-medium'}`}>{r.name}</span>
          <span className="block truncate text-xs text-[var(--color-muted)]">{[r.details?.team, r.details?.bike].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="shrink-0 text-right text-sm tabular-nums">
          <span className="block">{extra || time || ''}</span>
          {!!r.points && <span className="block text-xs text-[var(--color-muted)]">{r.points} Pkt.</span>}
        </span>
      </Link>
    </li>
  )
}

// Rennseite: Kopf mit Grand Prix, darunter das Ergebnis
export function RaceHeader({ e }: { e: EventWithTeams }) {
  const [gp, lauf] = (e.round ?? '').split(' · ')
  const length = useTrackLength(e.venue)
  return (
    <section className="mx-4 mt-2 rounded-xl bg-[var(--color-surface)] p-4 text-center">
      <p className="text-3xl" aria-hidden="true">{flagOf(e.venue) ?? sportIcon[e.sport_id ?? ''] ?? '🏁'}</p>
      <p className="mt-1 text-xl font-bold">{gp}</p>
      <p className="text-sm text-[var(--color-muted)]">{[sessionLabel(e.session), lauf].filter(Boolean).join(' · ')}</p>
      <p className="mt-2 text-sm">
        {e.status === 'live' ? <span className="font-semibold text-[var(--color-live)]">Läuft gerade</span>
          : e.time_confirmed === false ? `Zeitplan folgt (${new Date(e.start_time).toLocaleDateString('de-DE')})`
          : dateTime.format(new Date(e.start_time)) + ' Uhr'}
      </p>
      <TrackMap venue={e.venue} className="mx-auto mt-3 h-44 w-44" strokeWidth={3.5} />
      {e.venue && <p className="mt-2 text-xs text-[var(--color-muted)]">{e.venue}{length ? ` · ${length}` : ''}</p>}
    </section>
  )
}

export function RaceResults({ e, highlightIds }: { e: EventWithTeams; highlightIds: string[] }) {
  const show = e.status !== 'scheduled'
  const { data, isLoading } = useRaceResults(e.id, show)
  if (!show) return <Hint>Das Rennen hat noch nicht begonnen.</Hint>
  if (isLoading) return <Hint>Lade Ergebnis …</Hint>
  if (!data?.length) return <Hint>{e.status === 'live' ? 'Das Rennen läuft. Das Ergebnis kommt nach der Zielflagge.' : 'Ergebnis folgt in Kürze.'}</Hint>
  return (
    <ul className="mx-4 divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
      {data.map((r, i) => <ResultRow key={r.team_id} r={r} leader={i === 0} highlight={highlightIds.includes(r.team_id)} />)}
    </ul>
  )
}
