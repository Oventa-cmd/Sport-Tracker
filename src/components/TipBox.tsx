import { Link } from 'react-router-dom'
import { setTip, tipPoints, useTips } from '../data/tips'
import type { EventWithTeams } from '../domain/types'

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const btn = 'flex h-11 w-11 items-center justify-center rounded-full bg-black/5 text-xl font-semibold active:opacity-60 dark:bg-white/10 disabled:opacity-30'
  return (
    <div className="flex items-center gap-2" aria-label={label}>
      <button className={btn} disabled={value <= 0} onClick={() => onChange(value - 1)} aria-label={`${label} weniger`}>−</button>
      <span className="w-8 text-center text-3xl font-bold tabular-nums">{value}</span>
      <button className={btn} disabled={value >= 15} onClick={() => onChange(value + 1)} aria-label={`${label} mehr`}>+</button>
    </div>
  )
}

// Tipp abgeben (bis Anpfiff), danach Tipp und Punkte anzeigen
export function TipBox({ e }: { e: EventWithTeams }) {
  const tip = useTips().tipOf(e.id)
  const open = e.status === 'scheduled' && e.time_confirmed !== false && Date.parse(e.start_time) > Date.now()
  const done = e.status === 'finished'
  if (!open && !tip) return null
  const save = (h: number, a: number) => setTip({ id: e.id, start_time: e.start_time, h, a })
  const pts = tip && done ? tipPoints(tip, e.home?.score ?? 0, e.away?.score ?? 0) : null
  return (
    <section className="mx-4 mt-3 rounded-xl bg-[var(--color-surface)] px-4 py-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">Dein Tipp</h2>
        <Link to="/tipps" className="text-sm text-[var(--color-accent)]">Alle Tipps ›</Link>
      </div>
      {open ? (
        <div className="mt-2 flex items-center justify-between">
          <Stepper label={e.home?.short_name ?? 'Heim'} value={tip?.h ?? 0} onChange={(n) => save(n, tip?.a ?? 0)} />
          <span className="text-2xl font-bold">:</span>
          <Stepper label={e.away?.short_name ?? 'Gast'} value={tip?.a ?? 0} onChange={(n) => save(tip?.h ?? 0, n)} />
        </div>
      ) : (
        <p className="mt-1 flex items-baseline justify-between">
          <span className="text-2xl font-bold tabular-nums">{tip!.h}:{tip!.a}</span>
          <span className={`text-sm font-semibold ${pts ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)]'}`}>
            {pts == null ? 'Läuft noch' : pts === 1 ? '+1 Punkt' : `+${pts} Punkte`}
          </span>
        </p>
      )}
      {open && !tip && <p className="mt-2 text-xs text-[var(--color-muted)]">Tippen bis zum Anpfiff. Exakt 3 Punkte, Tordifferenz 2, Tendenz 1.</p>}
    </section>
  )
}
