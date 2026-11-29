import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { FavoriteStar } from '../components/FavoriteStar'
import { Hint, Section } from '../components/EventSection'
import { MatchCard } from '../components/MatchCard'
import { TeamLogo } from '../components/TeamLogo'
import { useTeam, useTeamEvents, useTeamStandings } from '../data/queries'
import { FormGuide } from '../components/FormGuide'
import { RankChart } from '../components/RankChart'
import { Link } from 'react-router-dom'
import { competitionPath } from '../lib/paths'
import { calendarAvailable, subscribeUrl } from '../lib/calendar'
import { CalendarButton } from '../components/CalendarButton'
import { useCompetitionEvents, useCompetitions } from '../data/queries'
import { useTabParam } from '../app/nav'
import { Segmented } from '../components/Segmented'

const TABS = ['upcoming', 'results'] as const

export function TeamPage() {
  const id = decodeURIComponent(useParams().id ?? '')
  const team = useTeam(id).data
  const { data, isLoading, error } = useTeamEvents([id])
  const { tab, setTab, anim } = useTabParam(TABS, 'upcoming')
  const standings = useTeamStandings(id).data ?? []
  const competitions = useCompetitions().data ?? []
  // Fahrer/Teams im Motorsport: kommende Rennen kommen aus dem Serienkalender
  const isRacer = team?.kind === 'driver' || team?.kind === 'constructor'
  const seriesId = standings[0]?.competition_id ?? ''
  const series = useCompetitionEvents(seriesId, isRacer && !!seriesId)

  const { upcoming, results } = useMemo(() => {
    const all = data ?? []
    return {
      // Kommend = noch nicht beendet (inkl. live), chronologisch
      upcoming: isRacer ? (series.data ?? []).filter((e) => e.status !== 'finished') : all.filter((e) => e.status !== 'finished'),
      // Ergebnisse = beendet, neueste zuerst
      results: all.filter((e) => e.status === 'finished').reverse(),
    }
  }, [data, isRacer, series.data])

  const list = tab === 'upcoming' ? upcoming : results

  return (
    <>
      <PageHeader
        title={team?.name ?? 'Verein'}
        back
        action={team && (
          <>
            <TeamLogo url={team.logo_url} name={team.short_name ?? team.name} />
            <FavoriteStar team={team} />
          </>
        )}
      >
        <Segmented value={tab} onChange={setTab} options={[
          { value: 'upcoming', label: `${isRacer ? 'Rennen' : 'Spielplan'} (${upcoming.length})` },
          { value: 'results', label: `Ergebnisse (${results.length})` },
        ]} />
      </PageHeader>

      {standings.map((s) => {
        const c = competitions.find((x) => x.id === s.competition_id)
        const stats: (readonly [string, string | number])[] = isRacer ? [
          ['WM-Platz', `${s.rank}.`], ['Punkte', s.details?.points ?? s.points], ['Siege', s.won],
        ] : [
          ['Platz', `${s.rank}.`], ['Punkte', s.points], ['Spiele', s.played],
          ['S-U-N', `${s.won}-${s.drawn}-${s.lost}`], ['Tore', `${s.goals_for}:${s.goals_against}`],
        ]
        return (
          <Link key={s.season_id} to={competitionPath(s.competition_id)}
            className="mx-4 mt-2 block rounded-xl bg-[var(--color-surface)] px-4 py-3">
            <p className="text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">{c?.name ?? 'Liga'} ›</p>
            {isRacer && s.details?.team && <p className="mt-1 text-sm">{[s.details.team, s.details.bike].filter(Boolean).join(' · ')}</p>}
            <dl className={`mt-2 grid text-center ${isRacer ? 'grid-cols-3' : 'grid-cols-5'}`}>
              {stats.map(([k, v]) => (
                <div key={k}>
                  <dd className="text-lg font-semibold tabular-nums">{v}</dd>
                  <dt className="text-[11px] text-[var(--color-muted)]">{k}</dt>
                </div>
              ))}
            </dl>
          </Link>
        )
      })}

      {!isRacer && <FormGuide teamId={id} results={results} />}
      {!isRacer && standings.filter((s) => competitions.find((c) => c.id === s.competition_id)?.type === 'league').map((s) => (
        <RankChart key={s.season_id} competitionId={s.competition_id} teamId={id} title={competitions.find((c) => c.id === s.competition_id)?.name ?? ''} />
      ))}

      {calendarAvailable && !isRacer && (
        <div className="mx-4 mt-2">
          <CalendarButton href={subscribeUrl([id])}>Spielplan im Kalender abonnieren</CalendarButton>
        </div>
      )}

      <div key={tab} className={anim}>
      {isLoading && <Hint>Lade Spiele …</Hint>}
      {error && <Hint>Konnte Spiele nicht laden.</Hint>}
      {data && list.length === 0 && (
        <Hint>{tab === 'upcoming' ? (isRacer ? 'Keine kommenden Rennen bekannt.' : 'Keine kommenden Spiele bekannt.') : 'Noch keine Ergebnisse.'}</Hint>
      )}
      {list.length > 0 && (
        <Section>
          {list.map((e) => <MatchCard key={e.id} e={e} showDate showCompetition highlightIds={[id]} />)}
        </Section>
      )}
      </div>
      <div className="h-4" />
    </>
  )
}
