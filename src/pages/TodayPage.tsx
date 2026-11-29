import { useMemo, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { MatchCard } from '../components/MatchCard'
import { useEventsOn } from '../data/queries'
import { isConfigured } from '../data/supabase'
import { addDays, formatDay, isSameDay } from '../lib/date'
import type { EventWithTeams } from '../domain/types'

export function TodayPage() {
  const [day, setDay] = useState(() => new Date())
  const { data, isLoading, error, dataUpdatedAt } = useEventsOn(day)
  const days = useMemo(() => [-1, 0, 1, 2].map((n) => addDays(new Date(), n)), [])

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
          {days.map((d) => {
            const active = isSameDay(d, day)
            const label = isSameDay(d, new Date()) ? 'Heute' : formatDay(d)
            return (
              <button
                key={d.toISOString()}
                onClick={() => setDay(d)}
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium ${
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

      {isLoading && <p className="p-4 text-[var(--color-muted)]">Lade Spiele …</p>}
      {error && <p className="p-4 text-[var(--color-live)]">Konnte Spiele nicht laden. Zeige letzten Stand, falls vorhanden.</p>}
      {data && data.length === 0 && <p className="p-4 text-[var(--color-muted)]">Keine Spiele an diesem Tag.</p>}

      {groups.map((g) => (
        <section key={g.name} className="mx-4 mt-4 overflow-hidden rounded-xl bg-[var(--color-surface)]">
          <h2 className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">{g.name}</h2>
          <div className="divide-y divide-black/5 dark:divide-white/5">
            {g.events.map((e) => <MatchCard key={e.id} e={e} />)}
          </div>
        </section>
      ))}

      {dataUpdatedAt > 0 && (
        <p className="p-4 text-center text-xs text-[var(--color-muted)]">
          Stand {new Date(dataUpdatedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
        </p>
      )}
    </>
  )
}
