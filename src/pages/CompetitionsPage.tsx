import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { useCompetitions } from '../data/queries'
import { competitionPath } from '../lib/paths'
import { useSport } from '../app/sport'
import { SeriesPage } from './CompetitionPage'

// Wettbewerbe der aktiven Sportart. Hat sie nur einen (F1, MotoGP), direkt dessen Seite.
export function CompetitionsPage() {
  const { sport } = useSport()
  const { data, isLoading, error } = useCompetitions()
  const list = (data ?? []).filter((c) => c.sport_id === sport.id)
  if (list.length === 1 && list[0].type === 'series') return <SeriesPage competition={list[0]} root />
  return (
    <>
      <PageHeader title="Wettbewerbe" />
      {isLoading && <Hint>Lade Wettbewerbe …</Hint>}
      {error && <Hint>Konnte Wettbewerbe nicht laden.</Hint>}
      {data && list.length === 0 && <Hint>Noch keine Wettbewerbe.</Hint>}
      {list.length > 0 && (
        <ul className="mx-4 mt-3 divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
          {list.map((c) => (
            <li key={c.id}>
              <Link to={competitionPath(c.id)} className="flex min-h-[52px] items-center px-4 active:bg-black/5 dark:active:bg-white/5">
                <span className="flex-1">{c.name}</span>
                <span className="text-[var(--color-muted)]" aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {sport.id === 'football' && (
        <p className="p-4 text-xs text-[var(--color-muted)]">Champions League, Europa League und Länderspiele folgen.</p>
      )}
    </>
  )
}
