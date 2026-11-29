import { useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { MatchCard } from '../components/MatchCard'
import { useEventsOn, useNextMatchDay, useTeamEvents } from '../data/queries'
import { useFavorites } from '../data/favorites'
import { Section } from '../components/EventSection'
import { isConfigured } from '../data/supabase'
import { dayDiff, formatDay, formatLongDate, fromDateParam, relativeDay, startOfDay, toDateParam } from '../lib/date'
import { DatePickerButton, DayStrip } from '../components/DayStrip'
import type { EventWithTeams } from '../domain/types'
import { sportOfId, useSport } from '../app/sport'
import { NextUp } from '../components/NextUp'

export function TodayPage() {
  // Gewählter Tag steht in der URL (?tag=2026-12-05), so bleibt er nach dem Zurückkommen erhalten
  const [params, setParams] = useSearchParams()
  const dayKey = params.get('tag') ?? toDateParam(new Date())
  const day = useMemo(() => startOfDay(fromDateParam(dayKey) ?? new Date()), [dayKey])
  const isToday = dayDiff(day, new Date()) === 0
  const setDay = (d: Date) => {
    const next = new URLSearchParams(params)
    if (dayDiff(d, new Date()) === 0) next.delete('tag')
    else next.set('tag', toDateParam(d))
    setParams(next, { replace: true, preventScrollReset: true })
  }
  // Animation: späterer Tag kommt von rechts, früherer von links
  const prevDay = useRef(day)
  const anim = useRef('')
  if (prevDay.current.getTime() !== day.getTime()) {
    anim.current = day > prevDay.current ? 'anim-forward' : 'anim-back'
    prevDay.current = day
  }
  // Nur die Sportart des Drehtellers
  const { sport } = useSport()
  const query = useEventsOn(day)
  const { isLoading, error, dataUpdatedAt } = query
  const data = useMemo(() => query.data?.filter((e) => sportOfId(e.id) === sport.id), [query.data, sport.id])
  const nextDay = useNextMatchDay(day, !!data && data.length === 0, sport.prefix).data
  const favIds = useFavorites().ids.filter((id) => sportOfId(id) === sport.id)
  const isFav = (e: EventWithTeams) =>
    (!!e.home && favIds.includes(e.home.id)) || (!!e.away && favIds.includes(e.away.id))
  const favToday = (data ?? []).filter(isFav)

  // Spielen die Favoriten an diesem Tag nicht: nächstes Spiel anzeigen
  const favEvents = useTeamEvents(favToday.length === 0 && !isToday ? favIds : [])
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
      <PageHeader
        title={sport.title}
        action={
          <>
            {!isToday && (
              <button onClick={() => setDay(new Date())} className="min-h-[44px] px-2 text-sm font-medium text-[var(--color-accent)] active:opacity-60">
                Heute
              </button>
            )}
            <DatePickerButton day={day} onSelect={setDay} />
          </>
        }
      >
        <DayStrip day={day} onSelect={setDay} favIds={favIds} idPrefix={sport.prefix} />
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          {relativeDay(day) ? `${relativeDay(day)}, ` : ''}{formatLongDate(day)}
        </p>
      </PageHeader>

      {!isConfigured && (
        <p className="mx-4 mt-2 rounded-lg bg-[var(--color-surface)] p-3 text-sm text-[var(--color-muted)]">
          Beispieldaten. Supabase ist noch nicht verbunden.
        </p>
      )}

      <div key={dayKey} className={anim.current}>
      {isToday && <NextUp sport={sport} favIds={favIds} />}
      {isLoading && <p className="p-4 text-[var(--color-muted)]">Lade Spiele …</p>}
      {error && <p className="p-4 text-[var(--color-live)]">Konnte Spiele nicht laden. Zeige letzten Stand, falls vorhanden.</p>}
      {data && data.length === 0 && (
        <div className="p-4 text-[var(--color-muted)]">
          <p>Keine {sport.noun} an diesem Tag.</p>
          {nextDay && (
            <button onClick={() => setDay(new Date(nextDay))}
              className="mt-3 min-h-[44px] rounded-xl bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-accent)] active:opacity-60">
              {sport.id === 'football' ? 'Nächster Spieltag' : 'Nächstes Rennen'}: {formatDay(new Date(nextDay))} ›
            </button>
          )}
        </div>
      )}

      {favToday.length > 0 && (
        <Section title="Favoriten">
          {favToday.map((e) => <MatchCard key={e.id} e={e} showCompetition highlightIds={favIds} />)}
        </Section>
      )}
      {favToday.length === 0 && !isToday && nextFav && (
        <Section title={sport.id === 'football' ? 'Nächstes Spiel deiner Favoriten' : 'Nächstes Rennen'}>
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
