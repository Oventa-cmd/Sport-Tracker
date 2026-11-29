import { useEffect, useMemo, useRef } from 'react'
import { addDays, dayDiff, dayMonth, relativeDay, toDateParam, weekdayShort } from '../lib/date'
import { useMatchDays } from '../data/queries'

// Wischbare Tagesleiste: nur Tage mit Spielen (plus heute und der gewählte Tag).
// Punkt grün = ein Favorit spielt.
export function DayStrip({ day, onSelect, favIds, idPrefix = '' }: { day: Date; onSelect: (d: Date) => void; favIds: string[]; idPrefix?: string }) {
  const today = new Date()
  // Fenster: 1 Monat zurück, 3 Monate vor. Liegt der Tag weiter weg, wandert das Fenster mit.
  const anchor = dayDiff(day, today) < -30 || dayDiff(day, today) > 90 ? day : today
  const anchorKey = toDateParam(anchor)
  const allDays = useMemo(() => Array.from({ length: 121 }, (_, i) => addDays(anchor, i - 30)), [anchorKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const matchDays = useMatchDays(allDays[0], allDays[allDays.length - 1]).data

  const marks = useMemo(() => {
    const m = new Map<string, 'fav' | 'any'>()
    for (const e of matchDays ?? []) {
      if (!e.id.startsWith(idPrefix)) continue
      const k = toDateParam(new Date(e.start_time))
      if (e.team_ids.some((t) => favIds.includes(t))) m.set(k, 'fav')
      else if (!m.has(k)) m.set(k, 'any')
    }
    return m
  }, [matchDays, favIds, idPrefix])

  // Leere Tage ausblenden. Heute und der gewählte Tag bleiben immer sichtbar.
  const selKey = toDateParam(day)
  const todayKey = toDateParam(today)
  const days = useMemo(() => {
    if (!matchDays) return allDays.slice(23, 37) // solange geladen wird: 1 Woche um heute
    return allDays.filter((d) => {
      const k = toDateParam(d)
      return marks.has(k) || k === todayKey || k === selKey
    })
  }, [allDays, matchDays, marks, todayKey, selKey])

  // Gewählten Tag in die Mitte scrollen
  const strip = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>(`[data-day="${selKey}"]`)
    const box = strip.current
    if (!el || !box) return
    const left = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2
    box.scrollTo({ left, behavior: first.current ? 'auto' : 'smooth' })
    first.current = false
  }, [selKey, anchorKey, days.length])

  return (
    <div ref={strip} className="no-scrollbar -mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 py-1">
      {days.map((d) => {
        const key = toDateParam(d)
        const active = key === selKey
        const rel = relativeDay(d)
        const mark = marks.get(key)
        return (
          <button
            key={key}
            data-day={key}
            onClick={() => onSelect(d)}
            className={`flex min-h-[52px] min-w-[52px] shrink-0 snap-center flex-col items-center justify-center rounded-xl px-2 transition-colors ${
              active ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-surface)]'
            }`}
          >
            <span className={`text-[11px] leading-tight ${active ? '' : 'text-[var(--color-muted)]'}`}>{rel ?? weekdayShort(d)}</span>
            <span className="text-sm leading-tight font-semibold tabular-nums">{dayMonth(d)}</span>
            <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
              !mark ? 'opacity-0' : active ? 'bg-white' : mark === 'fav' ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-muted)]'
            }`} />
          </button>
        )
      })}
    </div>
  )
}

// Kalender-Knopf: öffnet die Datumsauswahl des iPhones
export function DatePickerButton({ day, onSelect }: { day: Date; onSelect: (d: Date) => void }) {
  return (
    <label className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-accent)] active:opacity-60" aria-label="Datum wählen">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
      </svg>
      <input
        type="date"
        value={toDateParam(day)}
        onChange={(e) => {
          const [y, m, d] = e.target.value.split('-').map(Number)
          if (y && m && d) onSelect(new Date(y, m - 1, d))
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  )
}
