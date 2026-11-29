import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint, Section } from '../components/EventSection'
import { Segmented } from '../components/Segmented'
import { StandingsTable } from '../components/StandingsTable'
import { SeriesStandings } from '../components/SeriesStandings'
import { ScorerList } from '../components/ScorerList'
import { TeamList } from '../components/TeamList'
import { MatchCard } from '../components/MatchCard'
import { useCompetitionEvents, useCompetitions, useCompetitionTeams, useStandings, useTopScorers } from '../data/queries'
import { useFavorites } from '../data/favorites'
import { useTabParam } from '../app/nav'
import type { Competition } from '../domain/types'

type Tab = 'table' | 'scorers' | 'teams' | 'races' | 'drivers' | 'constructors'

export function CompetitionPage() {
  const id = decodeURIComponent(useParams().id ?? '')
  const competition = useCompetitions().data?.find((c) => c.id === id)
  if (competition?.type === 'series') return <SeriesPage competition={competition} />
  return <LeaguePage id={id} competition={competition} />
}

// Fußball: Tabelle, Torjäger, Vereine
function LeaguePage({ id, competition }: { id: string; competition?: Competition }) {
  const isCup = competition?.type === 'cup'
  const { ids: favIds } = useFavorites()

  const standings = useStandings(id)
  const scorers = useTopScorers(id)
  const teams = useCompetitionTeams(id)

  const options: { value: Tab; label: string }[] = [
    ...(isCup ? [] : [{ value: 'table' as const, label: 'Tabelle' }]),
    { value: 'scorers' as const, label: 'Torjäger' },
    { value: 'teams' as const, label: 'Vereine' },
  ]
  const { tab, setTab, anim } = useTabParam(options.map((o) => o.value), options[0].value)

  return (
    <>
      <PageHeader title={competition?.name ?? 'Wettbewerb'} back>
        <Segmented value={tab} options={options} onChange={setTab} />
      </PageHeader>
      <div key={tab} className={`mx-4 mt-2 pb-4 ${anim}`}>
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

// Rennserie (F1, MotoGP): Rennen, Fahrer-WM, Team-WM
// root: direkt als Tab-Seite (ohne Zurück), wenn die Sportart nur diese Serie hat
export function SeriesPage({ competition, root = false }: { competition: Competition; root?: boolean }) {
  const id = competition.id
  const { ids: favIds } = useFavorites()
  const standings = useStandings(id)
  const events = useCompetitionEvents(id, true)
  const drivers = (standings.data ?? []).filter((r) => r.kind === 'driver')
  const constructors = (standings.data ?? []).filter((r) => r.kind === 'constructor')

  const options: { value: Tab; label: string }[] = [
    { value: 'races', label: 'Rennen' },
    { value: 'drivers', label: 'Fahrer' },
    ...(constructors.length ? [{ value: 'constructors' as const, label: 'Teams' }] : []),
  ]
  const { tab, setTab, anim } = useTabParam(options.map((o) => o.value), 'races')

  const { upcoming, done } = useMemo(() => {
    const all = events.data ?? []
    return {
      upcoming: all.filter((e) => e.status !== 'finished'),
      done: all.filter((e) => e.status === 'finished').reverse(),
    }
  }, [events.data])

  return (
    <>
      <PageHeader title={competition.name} back={!root}>
        <Segmented value={tab} options={options} onChange={setTab} />
      </PageHeader>
      <div key={tab} className={`pb-4 ${anim}`}>
        {tab === 'races' && (
          events.isLoading ? <Hint>Lade Rennen …</Hint>
          : events.error ? <Hint>Konnte Rennen nicht laden.</Hint>
          : (
            <>
              {upcoming.length > 0 ? (
                <Section title="Nächste Rennen">
                  {upcoming.map((e) => <MatchCard key={e.id} e={e} showDate highlightIds={favIds} />)}
                </Section>
              ) : (
                <Hint>Die Saison ist vorbei. Der neue Kalender erscheint, sobald er veröffentlicht ist.</Hint>
              )}
              {done.length > 0 && (
                <Section title="Ergebnisse">
                  {done.map((e) => <MatchCard key={e.id} e={e} showDate highlightIds={favIds} />)}
                </Section>
              )}
            </>
          )
        )}
        {(tab === 'drivers' || tab === 'constructors') && (
          <div className="mx-4 mt-2">
            {standings.isLoading ? <Hint>Lade WM-Stand …</Hint>
              : (tab === 'drivers' ? drivers : constructors).length
                ? <SeriesStandings rows={tab === 'drivers' ? drivers : constructors} highlightIds={favIds} label={tab === 'drivers' ? 'Fahrer' : 'Team'} />
                : <Hint>Noch kein WM-Stand.</Hint>}
          </div>
        )}
      </div>
    </>
  )
}
