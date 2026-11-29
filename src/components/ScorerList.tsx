import { Link } from 'react-router-dom'
import type { TopScorer } from '../domain/types'
import { teamPath } from '../lib/paths'
import { TeamLogo } from './TeamLogo'

export function ScorerList({ rows }: { rows: TopScorer[] }) {
  // Platz teilen bei gleicher Toranzahl
  let rank = 0
  return (
    <ul className="divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] text-sm dark:divide-white/5">
      {rows.map((s, i) => {
        if (i === 0 || rows[i - 1].goals !== s.goals) rank = i + 1
        return (
          <li key={`${s.player}-${s.team_id}`}>
            <Link to={teamPath(s.team_id)} className="flex min-h-[52px] items-center gap-3 px-3">
              <span className="w-6 text-right tabular-nums text-[var(--color-muted)]">{rank}</span>
              <TeamLogo url={s.logo_url} name={s.short_name ?? s.team_name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{s.player}</span>
                <span className="block truncate text-xs text-[var(--color-muted)]">
                  {s.team_name}{s.penalties > 0 ? ` · ${s.penalties} Elfm.` : ''}
                </span>
              </span>
              <span className="w-8 text-right text-base font-semibold tabular-nums">{s.goals}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
