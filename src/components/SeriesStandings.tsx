import { Link } from 'react-router-dom'
import type { StandingRow } from '../domain/types'
import { teamPath } from '../lib/paths'

// WM-Stand für Fahrer oder Teams: Platz, Name (+ Team), Siege, Punkte
export function SeriesStandings({ rows, highlightIds, label }: { rows: StandingRow[]; highlightIds: string[]; label: string }) {
  return (
    <div className="overflow-hidden rounded-xl bg-[var(--color-surface)] text-sm">
      <div className="flex h-9 items-center gap-2 px-3 text-xs text-[var(--color-muted)]">
        <span className="w-6 text-right">#</span>
        <span className="flex-1 pl-1">{label}</span>
        <span className="w-10 text-right">Siege</span>
        <span className="w-12 text-right">Pkt</span>
      </div>
      <ul className="divide-y divide-black/5 dark:divide-white/5">
        {rows.map((r) => {
          const fav = highlightIds.includes(r.team_id)
          const sub = [r.details?.team, r.details?.bike].filter(Boolean).join(' · ')
          return (
            <li key={r.team_id}>
              <Link to={teamPath(r.team_id)} className={`flex min-h-[48px] items-center gap-2 px-3 py-1 active:bg-black/5 dark:active:bg-white/5 ${fav ? 'font-semibold' : ''}`}>
                <span className="w-6 text-right tabular-nums text-[var(--color-muted)]">{r.rank}</span>
                <span className="min-w-0 flex-1 pl-1">
                  <span className="block truncate">{r.name}</span>
                  {sub && <span className="block truncate text-xs font-normal text-[var(--color-muted)]">{sub}</span>}
                </span>
                <span className="w-10 text-right tabular-nums">{r.won}</span>
                <span className="w-12 text-right font-semibold tabular-nums">{r.details?.points ?? r.points}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
