import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { FavoriteStar } from '../components/FavoriteStar'
import { Hint, Section } from '../components/EventSection'
import { MatchCard } from '../components/MatchCard'
import { TeamLogo } from '../components/TeamLogo'
import { useTeam, useTeamEvents } from '../data/queries'

type Tab = 'upcoming' | 'results'

export function TeamPage() {
  const id = decodeURIComponent(useParams().id ?? '')
  const team = useTeam(id).data
  const { data, isLoading, error } = useTeamEvents([id])
  const [tab, setTab] = useState<Tab>('upcoming')

  const { upcoming, results } = useMemo(() => {
    const all = data ?? []
    return {
      // Kommend = noch nicht beendet (inkl. live), chronologisch
      upcoming: all.filter((e) => e.status !== 'finished'),
      // Ergebnisse = beendet, neueste zuerst
      results: all.filter((e) => e.status === 'finished').reverse(),
    }
  }, [data])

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
        <div className="grid grid-cols-2 rounded-lg bg-[var(--color-surface)] p-1 text-sm font-medium">
          {(['upcoming', 'results'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`min-h-[36px] rounded-md ${tab === t ? 'bg-[var(--color-bg)] shadow-sm' : 'text-[var(--color-muted)]'}`}
            >
              {t === 'upcoming' ? `Spielplan (${upcoming.length})` : `Ergebnisse (${results.length})`}
            </button>
          ))}
        </div>
      </PageHeader>

      {isLoading && <Hint>Lade Spiele …</Hint>}
      {error && <Hint>Konnte Spiele nicht laden.</Hint>}
      {data && list.length === 0 && (
        <Hint>{tab === 'upcoming' ? 'Keine kommenden Spiele bekannt.' : 'Noch keine Ergebnisse.'}</Hint>
      )}
      {list.length > 0 && (
        <Section>
          {list.map((e) => <MatchCard key={e.id} e={e} showDate showCompetition highlightIds={[id]} />)}
        </Section>
      )}
      <div className="h-4" />
    </>
  )
}
