import { useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { TeamList } from '../components/TeamList'
import { useCompetitions, useCompetitionTeams } from '../data/queries'

export function CompetitionPage() {
  const id = decodeURIComponent(useParams().id ?? '')
  const competition = useCompetitions().data?.find((c) => c.id === id)
  const { data, isLoading, error } = useCompetitionTeams(id)

  return (
    <>
      <PageHeader title={competition?.name ?? 'Wettbewerb'} back />
      <div className="mx-4 mt-2">
        {isLoading && <Hint>Lade Vereine …</Hint>}
        {error && <Hint>Konnte Vereine nicht laden.</Hint>}
        {data && <TeamList teams={data} />}
      </div>
      <p className="p-4 text-xs text-[var(--color-muted)]">Tabelle und Torjäger kommen in Meilenstein 3.</p>
    </>
  )
}
