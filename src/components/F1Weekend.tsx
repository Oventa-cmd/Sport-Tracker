import { Link } from 'react-router-dom'
import { useF1Weekend } from '../data/f1weekend'
import { teamPath } from '../lib/paths'
import { Section } from './EventSection'

const day = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })
const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' })

// Zeitplan des Wochenendes und Startaufstellung (Qualifying)
export function F1Weekend({ eventId, highlightIds }: { eventId: string; highlightIds: string[] }) {
  const { data } = useF1Weekend(eventId)
  if (!data) return null
  const now = Date.now()
  const next = data.sessions.find((s) => Date.parse(s.start) > now)?.key
  return (
    <>
      {data.sessions.length > 0 && (
        <Section title="Wochenende">
          {data.sessions.map((s) => {
            const d = new Date(s.start), past = d.getTime() < now - 2 * 3600e3
            return (
              <div key={s.key} className={`flex min-h-[44px] items-center gap-3 px-4 ${past ? 'text-[var(--color-muted)]' : ''}`}>
                <span className={`flex-1 ${s.key === next ? 'font-semibold text-[var(--color-accent)]' : ''}`}>{s.label}</span>
                <span className="text-sm tabular-nums">{day.format(d)}, {time.format(d)}</span>
              </div>
            )
          })}
        </Section>
      )}
      {data.quali.length > 0 && (
        <Section title="Startaufstellung (Qualifying)">
          {data.quali.map((q) => {
            const fav = highlightIds.includes(`f1:driver:${q.driverId}`)
            return (
              <Link key={q.driverId} to={teamPath(`f1:driver:${q.driverId}`)} className="flex min-h-[44px] items-center gap-3 px-4 active:bg-black/5 dark:active:bg-white/5">
                <span className="w-6 text-right text-sm font-semibold tabular-nums text-[var(--color-muted)]">{q.position}</span>
                <span className="min-w-0 flex-1 truncate">
                  <span className={fav ? 'font-semibold' : ''}>{q.name}</span>
                  <span className="ml-2 text-xs text-[var(--color-muted)]">{q.team}</span>
                </span>
                <span className="text-sm tabular-nums text-[var(--color-muted)]">{q.time}</span>
              </Link>
            )
          })}
        </Section>
      )}
    </>
  )
}
