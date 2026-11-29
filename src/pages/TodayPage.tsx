import { useMemo } from 'react'
import { PageHeader } from '../components/PageHeader'
import { MatchCard } from '../components/MatchCard'
import { useEventsOn, useTeamEvents } from '../data/queries'
import { useFavorites } from '../data/favorites'
import { Section } from '../components/EventSection'
import { isConfigured } from '../data/supabase'
import { addDays, formatDay, isSameDay } from '../lib/date'
import type { EventWithTeams } from '../domain/types'
import { useTabParam } from '../app/nav'

const OFFSETS = ['-1', '0', '1', '2'] as const

export function TodayPage() {
  // Gewählter Tag steht in der URL (?tag=1), so bleibt er nach dem Zurückkommen erhalten
  const { tab: offset, setTab: setOffset, anim } = useTabParam(OFFSETS, '0', { param: 'tag', swipe: false })
  const day = useMemo(() => addDays(new Date(), Number(offset)), [offset])
  const { data, isLoading, error, dataUpdatedAt } = useEventsOn(day)
  const { ids: favIds } = useFavorites()
  const isFav = (e: EventWithTeams) =>
    (!!e.home && favIds.includes(e.home.id)) || (!!e.away && favIds.includes(e.away.id))
  const favToday = (data ?? []).filter(isFav)

  // Spielen die Favoriten an diesem Tag nicht: nächstes Spiel anzeigen
  const favEvents = useTeamEvents(favToday.length === 0 ? favIds : [])
  const nextFav = favEvents.data?.find((e) => e.status !== 'finished' && Date.parse(e.start_time) > Date.now())

  // Nach Wettbewerb gruppieren, Reihenfolge über sort_order
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; order: number; events: EventWithTeams[] }>()
    for (const e of data ?? []) {
      const g = map.get(e.competition.id) ?? { name: e.competition.name, order: e.competition.sort_order, events: [] }
      g.events.push(e)
      map.set(e.competition.id, g)
    }
    return [...map.values()].sort((a, b) => a.order - b.order)
  }, [data])

  return (
    <>
      <PageHeader title="Meine Spiele">
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {OFFSETS.map((o) => {
            const d = addDays(new Date(), Number(o))
            const active = o === offset
            const label = isSameDay(d, new Date()) ? 'Heute' : formatDay(d)
            return (
              <button
                key={o}
                onClick={() => setOffset(o)}
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${
                  active ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-surface)]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </PageHeader>

      {!isConfigured && (
        <p className="mx-4 mt-2 rounded-lg bg-[var(--color-surface)] p-3 text-sm text-[var(--color-muted)]">
          Beispieldaten. Supabase ist noch nicht verbunden.
        </p>
      )}

      <div key={offset} className={anim}>
      {isLoading && <p className="p-4 text-[var(--color-muted)]">Lade Spiele …</p>}
      {error && <p className="p-4 text-[var(--color-live)]">Konnte Spiele nicht laden. Zeige letzten Stand, falls vorhanden.</p>}
      {data && data.length === 0 && <p className="p-4 text-[var(--color-muted)]">Keine Spiele an diesem Tag.</p>}

      {favToday.length > 0 && (
        <Section title="Favoriten">
          {favToday.map((e) => <MatchCard key={e.id} e={e} showCompetition highlightIds={favIds} />)}
        </Section>
      )}
      {favToday.length === 0 && nextFav && (
        <Section title="Nächstes Spiel deiner Favoriten">
          <MatchCard e={nextFav} showDate showCompetition highlightIds={favIds} />
        </Section>
      )}

      {groups.map((g) => (
        <Section key={g.name} title={g.name}>
          {g.events.map((e) => <MatchCard key={e.id} e={e} highlightIds={favIds} />)}
        </Section>
      ))}

      {dataUpdatedAt > 0 && (
        <p className="p-4 text-center text-xs text-[var(--color-muted)]">
          Stand {new Date(dataUpdatedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
        </p>
      )}
      </div>
    </>
  )
}
