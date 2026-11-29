import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { useCompetitions } from '../data/queries'
import { competitionPath } from '../lib/paths'
import type { Competition } from '../domain/types'

// Gruppen in dieser Reihenfolge
const groups: { title: string; icon: string; sports: string[] }[] = [
  { title: 'Fußball', icon: '⚽', sports: ['football'] },
  { title: 'Motorsport', icon: '🏁', sports: ['formula1', 'motogp'] },
  { title: 'Darts', icon: '🎯', sports: ['darts'] },
]

export function CompetitionsPage() {
  const { data, isLoading, error } = useCompetitions()
  const bySport = (sports: string[]) => (data ?? []).filter((c: Competition) => sports.includes(c.sport_id))
  return (
    <>
      <PageHeader title="Wettbewerbe" />
      {isLoading && <Hint>Lade Wettbewerbe …</Hint>}
      {error && <Hint>Konnte Wettbewerbe nicht laden.</Hint>}
      {data && data.length === 0 && <Hint>Noch keine Wettbewerbe. Supabase verbunden?</Hint>}
      {groups.map((g) => {
        const list = bySport(g.sports)
        if (!list.length) return null
        return (
          <section key={g.title} className="mt-3">
            <h2 className="mx-4 mb-1 text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">{g.icon} {g.title}</h2>
            <ul className="mx-4 divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
              {list.map((c) => (
                <li key={c.id}>
                  <Link to={competitionPath(c.id)} className="flex min-h-[52px] items-center px-4 active:bg-black/5 dark:active:bg-white/5">
                    <span className="flex-1">{c.name}</span>
                    <span className="text-[var(--color-muted)]" aria-hidden="true">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <p className="p-4 text-xs text-[var(--color-muted)]">
        Champions League, Europa League, Länderspiele und Darts folgen.
      </p>
    </>
  )
}
