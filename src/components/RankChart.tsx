import { useMemo, useState } from 'react'
import { useCompetitionEvents } from '../data/queries'

// Tabellenplatz nach jedem Spieltag, aus den Ergebnissen berechnet (Punkte, Tordifferenz, Tore)
function rankHistory(events: { round: string | null; status: string; home: { id: string; score: number | null } | null; away: { id: string; score: number | null } | null }[], teamId: string) {
  const byRound = new Map<number, typeof events>()
  for (const e of events) {
    const n = parseInt(e.round ?? '', 10)
    if (!n || e.status !== 'finished' || !e.home || !e.away) continue
    byRound.set(n, [...(byRound.get(n) ?? []), e])
  }
  const table = new Map<string, { pts: number; gd: number; gf: number }>()
  const row = (id: string) => table.get(id) ?? (table.set(id, { pts: 0, gd: 0, gf: 0 }), table.get(id)!)
  const out: { round: number; rank: number }[] = []
  for (const n of [...byRound.keys()].sort((a, b) => a - b)) {
    for (const e of byRound.get(n)!) {
      const h = row(e.home!.id), a = row(e.away!.id)
      const hs = e.home!.score ?? 0, as = e.away!.score ?? 0
      h.gf += hs; a.gf += as; h.gd += hs - as; a.gd += as - hs
      if (hs > as) h.pts += 3; else if (hs < as) a.pts += 3; else { h.pts++; a.pts++ }
    }
    if (!table.has(teamId)) continue
    const sorted = [...table.entries()].sort(([, x], [, y]) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf)
    out.push({ round: n, rank: sorted.findIndex(([id]) => id === teamId) + 1 })
  }
  return { points: out, teams: table.size }
}

const W = 320, H = 140, L = 28, R = 12, T = 12, B = 22

// Linie: Platz je Spieltag, Platz 1 oben. Antippen zeigt den Wert.
export function RankChart({ competitionId, teamId, title }: { competitionId: string; teamId: string; title: string }) {
  const { data } = useCompetitionEvents(competitionId, true)
  const { points, teams } = useMemo(() => rankHistory(data ?? [], teamId), [data, teamId])
  const [sel, setSel] = useState<number | null>(null)
  if (points.length < 3) return null
  const maxR = Math.max(...points.map((p) => p.round))
  const x = (r: number) => L + ((r - 1) / Math.max(1, maxR - 1)) * (W - L - R)
  const y = (k: number) => T + ((k - 1) / Math.max(1, teams - 1)) * (H - T - B)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.round).toFixed(1)} ${y(p.rank).toFixed(1)}`).join('')
  const shown = points[sel ?? points.length - 1]
  const ticks = [1, Math.round((teams + 1) / 2), teams]

  function pick(clientX: number, el: SVGSVGElement) {
    const box = el.getBoundingClientRect()
    const vx = ((clientX - box.left) / box.width) * W
    let best = 0
    points.forEach((p, i) => { if (Math.abs(x(p.round) - vx) < Math.abs(x(points[best].round) - vx)) best = i })
    setSel(best)
  }

  return (
    <section className="mx-4 mt-2 rounded-xl bg-[var(--color-surface)] px-4 py-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">Tabellenverlauf</h2>
        <span className="text-sm whitespace-nowrap tabular-nums">{shown.round}. Spieltag: <b>{shown.rank}.</b></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full touch-pan-y select-none" role="img"
        aria-label={`${title}: Tabellenplatz je Spieltag: ${points.map((p) => `${p.round}. Spieltag Platz ${p.rank}`).join(', ')}`}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && pick(e.clientX, e.currentTarget)}
        onPointerLeave={() => setSel(null)}>
        {ticks.map((k) => (
          <g key={k}>
            <line x1={L} x2={W - R} y1={y(k)} y2={y(k)} stroke="currentColor" strokeOpacity={0.1} />
            <text x={L - 6} y={y(k) + 4} textAnchor="end" fontSize="10" fill="var(--color-muted)">{k}.</text>
          </g>
        ))}
        {[1, maxR].map((r) => (
          <text key={r} x={x(r)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--color-muted)">{r}</text>
        ))}
        <path d={d} fill="none" stroke="var(--color-accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {sel != null && <line x1={x(shown.round)} x2={x(shown.round)} y1={T} y2={H - B} stroke="currentColor" strokeOpacity={0.25} />}
        <circle cx={x(shown.round)} cy={y(shown.rank)} r={4.5} fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth={2} />
      </svg>
    </section>
  )
}
