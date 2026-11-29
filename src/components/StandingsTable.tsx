import { Link } from 'react-router-dom'
import type { StandingRow } from '../domain/types'
import { teamPath } from '../lib/paths'
import { TeamLogo } from './TeamLogo'

// Ligatabelle: Platz, Verein, Spiele, Tordifferenz, Punkte. Favoriten fett.
export function StandingsTable({ rows, highlightIds }: { rows: StandingRow[]; highlightIds: string[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-[var(--color-surface)] text-sm">
      <div className="flex h-9 items-center gap-2 px-3 text-xs text-[var(--color-muted)]">
        <span className="w-6 text-right">#</span>
        <span className="flex-1 pl-8">Verein</span>
        <span className="w-7 text-right">Sp</span>
        <span className="w-9 text-right">Diff</span>
        <span className="w-8 text-right">Pkt</span>
      </div>
      <ul className="divide-y divide-black/5 dark:divide-white/5">
        {rows.map((r) => {
          const diff = r.goals_for - r.goals_against
          const fav = highlightIds.includes(r.team_id)
          return (
            <li key={r.team_id}>
              <Link to={teamPath(r.team_id)} className={`flex min-h-[44px] items-center gap-2 px-3 ${fav ? 'font-semibold' : ''}`}>
                <span className="w-6 text-right tabular-nums text-[var(--color-muted)]">{r.rank}</span>
                <TeamLogo url={r.logo_url} name={r.short_name ?? r.name} />
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <span className="w-7 text-right tabular-nums">{r.played}</span>
                <span className="w-9 text-right tabular-nums">{diff > 0 ? `+${diff}` : diff}</span>
                <span className="w-8 text-right font-semibold tabular-nums">{r.points}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
