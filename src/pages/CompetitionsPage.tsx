import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { useCompetitions } from '../data/queries'
import { competitionPath } from '../lib/paths'

export function CompetitionsPage() {
  const { data, isLoading, error } = useCompetitions()
  return (
    <>
      <PageHeader title="Wettbewerbe" />
      {isLoading && <Hint>Lade Wettbewerbe …</Hint>}
      {error && <Hint>Konnte Wettbewerbe nicht laden.</Hint>}
      {data && data.length === 0 && <Hint>Noch keine Wettbewerbe. Supabase verbunden?</Hint>}
      {data && data.length > 0 && (
        <ul className="mx-4 mt-2 divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
          {data.map((c) => (
            <li key={c.id}>
              <Link to={competitionPath(c.id)} className="flex min-h-[52px] items-center px-4">
                <span className="flex-1">{c.name}</span>
                <span className="text-[var(--color-muted)]" aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="p-4 text-xs text-[var(--color-muted)]">
        Champions League, Europa League, Länderspiele und Turniere folgen.
      </p>
    </>
  )
}
