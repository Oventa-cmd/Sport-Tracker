import { PageHeader } from '../components/PageHeader'
import { Hint, Section } from '../components/EventSection'
import { MatchCard } from '../components/MatchCard'
import { useEventsByIds } from '../data/queries'
import { tipPoints, useTips } from '../data/tips'

// Tipp-Übersicht: Punktestand und alle Tipps, neueste zuerst
export function TipsPage() {
  const { tips, tipOf } = useTips()
  const { data } = useEventsByIds(tips.map((t) => t.id))
  const scored = (data ?? []).filter((e) => e.status === 'finished').map((e) => tipPoints(tipOf(e.id)!, e.home?.score ?? 0, e.away?.score ?? 0))
  const total = scored.reduce((s, p) => s + p, 0)
  return (
    <>
      <PageHeader title="Tipp-Spiel" back />
      {tips.length === 0 ? <Hint>Noch keine Tipps. Öffne ein Spiel, das noch nicht begonnen hat, und gib deinen Tipp ab.</Hint> : (
        <>
          <dl className="mx-4 mt-2 grid grid-cols-3 rounded-xl bg-[var(--color-surface)] px-4 py-3 text-center">
            {[[total, 'Punkte'], [scored.length, 'gewertet'], [scored.filter((p) => p === 3).length, 'exakt']].map(([v, k]) => (
              <div key={k}><dd className="text-2xl font-bold tabular-nums">{v}</dd><dt className="text-[11px] text-[var(--color-muted)]">{k}</dt></div>
            ))}
          </dl>
          <Section>
            {(data ?? []).map((e) => {
              const t = tipOf(e.id)!
              const p = e.status === 'finished' ? tipPoints(t, e.home?.score ?? 0, e.away?.score ?? 0) : null
              return (
                <div key={e.id} className="relative">
                  <MatchCard e={e} showDate showCompetition />
                  <span className="pointer-events-none absolute top-2 right-4 text-xs tabular-nums text-[var(--color-muted)]">
                    Tipp {t.h}:{t.a}{p != null && <b className={p ? 'ml-1 text-[var(--color-accent)]' : 'ml-1'}>+{p}</b>}
                  </span>
                </div>
              )
            })}
          </Section>
        </>
      )}
      <div className="h-4" />
    </>
  )
}
