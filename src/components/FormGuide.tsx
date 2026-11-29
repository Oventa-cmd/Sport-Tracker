import { Link } from 'react-router-dom'
import type { EventWithTeams } from '../domain/types'
import { eventPath } from '../lib/paths'

type Result = 'S' | 'U' | 'N'
const style: Record<Result, string> = {
  S: 'bg-green-600 text-white',
  U: 'bg-black/15 text-[var(--color-text)] dark:bg-white/20',
  N: 'bg-red-600 text-white',
}

// Formkurve: letzte 5 Spiele (älteste links), Tippen öffnet das Spiel
export function FormGuide({ teamId, results }: { teamId: string; results: EventWithTeams[] }) {
  const last = results.slice(0, 5).reverse()
  if (!last.length) return null
  return (
    <div className="mx-4 mt-2 flex items-center gap-3 rounded-xl bg-[var(--color-surface)] px-4 py-3">
      <span className="text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">Form</span>
      <div className="flex flex-1 justify-end gap-1.5">
        {last.map((e) => {
          const home = e.home?.id === teamId
          const own = (home ? e.home?.score : e.away?.score) ?? 0
          const other = (home ? e.away?.score : e.home?.score) ?? 0
          const r: Result = own > other ? 'S' : own < other ? 'N' : 'U'
          const opp = (home ? e.away : e.home)
          return (
            <Link key={e.id} to={eventPath(e.id)} aria-label={`${opp?.name ?? ''} ${own}:${other}`}
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${style[r]}`}>
              {r}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
