import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { Segmented } from '../components/Segmented'
import { StandingsTable } from '../components/StandingsTable'
import { ScorerList } from '../components/ScorerList'
import { TeamList } from '../components/TeamList'
import { useCompetitions, useCompetitionTeams, useStandings, useTopScorers } from '../data/queries'
import { useFavorites } from '../data/favorites'

type Tab = 'table' | 'scorers' | 'teams'

export function CompetitionPage() {
  const id = decodeURIComponent(useParams().id ?? '')
  const competition = useCompetitions().data?.find((c) => c.id === id)
  const isCup = competition?.type === 'cup'
  const [chosen, setTab] = useState<Tab | null>(null)
  const tab: Tab = chosen ?? (isCup ? 'scorers' : 'table')
  const { ids: favIds } = useFavorites()

  const standings = useStandings(id)
  const scorers = useTopScorers(id)
  const teams = useCompetitionTeams(id)

  const options = [
    ...(isCup ? [] : [{ value: 'table' as const, label: 'Tabelle' }]),
    { value: 'scorers' as const, label: 'Torjäger' },
    { value: 'teams' as const, label: 'Vereine' },
  ]

  return (
    <>
      <PageHeader title={competition?.name ?? 'Wettbewerb'} back>
        <Segmented value={tab} options={options} onChange={setTab} />
      </PageHeader>
      <div className="mx-4 mt-2 pb-4">
        {tab === 'table' && (
          standings.isLoading ? <Hint>Lade Tabelle …</Hint>
          : standings.error ? <Hint>Konnte Tabelle nicht laden.</Hint>
          : standings.data?.length ? <StandingsTable rows={standings.data} highlightIds={favIds} />
          : <Hint>Keine Tabelle vorhanden.</Hint>
        )}
        {tab === 'scorers' && (
          scorers.isLoading ? <Hint>Lade Torjäger …</Hint>
          : scorers.error ? <Hint>Konnte Torjäger nicht laden.</Hint>
          : scorers.data?.length ? (
            <>
              <ScorerList rows={scorers.data} />
              <p className="pt-3 text-xs text-[var(--color-muted)]">Gezählt aus den Torschützen der Spiele (ohne Eigentore).</p>
            </>
          )
          : <Hint>Noch keine Tore.</Hint>
        )}
        {tab === 'teams' && (
          teams.isLoading ? <Hint>Lade Vereine …</Hint>
          : teams.error ? <Hint>Konnte Vereine nicht laden.</Hint>
          : teams.data && <TeamList teams={teams.data} />
        )}
      </div>
    </>
  )
}
