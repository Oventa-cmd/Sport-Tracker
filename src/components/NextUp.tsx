import { useEffect, useState } from 'react'
import { MatchCard } from './MatchCard'
import { useCompetitionEvents, useTeamEvents } from '../data/queries'
import type { SportDef } from '../app/sport'
import type { EventWithTeams } from '../domain/types'

// "in 2 T 4 Std", "in 3 Std 12 Min", "in 12 Min"
export function countdown(ms: number): string {
  const min = Math.max(0, Math.ceil(ms / 60_000))
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60
  if (d > 0) return `in ${d} T${h ? ` ${h} Std` : ''}`
  if (h > 0) return `in ${h} Std${m ? ` ${m} Min` : ''}`
  return min > 0 ? `in ${m} Min` : 'gleich'
}

const upcoming = (list?: EventWithTeams[]) =>
  list?.find((e) => e.status === 'scheduled' && e.time_confirmed !== false && Date.parse(e.start_time) > Date.now())

// Countdown zum nächsten Spiel der Favoriten. Bei Rennserien ohne Favorit: nächstes Rennen der Serie.
export function NextUp({ sport, favIds }: { sport: SportDef; favIds: string[] }) {
  const fav = upcoming(useTeamEvents(favIds).data)
  const racing = sport.id !== 'football'
  const series = upcoming(useCompetitionEvents(sport.prefix + 'wc', racing && !fav).data)
  const e = fav ?? series
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  if (!e) return null
  return (
    <section className="mx-4 mt-3 overflow-hidden rounded-xl bg-[var(--color-surface)] ring-1 ring-[var(--color-accent)]/30">
      <div className="flex items-baseline justify-between px-4 pt-3">
        <h2 className="text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">
          {racing ? 'Nächstes Rennen' : 'Nächstes Spiel'}
        </h2>
        <span className="text-lg font-bold tabular-nums text-[var(--color-accent)]">{countdown(Date.parse(e.start_time) - now)}</span>
      </div>
      <MatchCard e={e} showDate showCompetition highlightIds={favIds} />
    </section>
  )
}
