import { useQuery } from '@tanstack/react-query'
import { Section } from './EventSection'

// Direktvergleich aller bisherigen Duelle, direkt von OpenLigaDB (öffentlich, CORS erlaubt)
interface OMatch {
  matchID: number; matchDateTimeUTC: string; matchIsFinished: boolean; leagueName: string
  team1: { teamId: number }; team2: { teamId: number }
  matchResults: { resultTypeID: number; pointsTeam1: number; pointsTeam2: number }[]
}

const oldbId = (id?: string) => /^oldb:team:(\d+)$/.exec(id ?? '')?.[1]
const date = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })

export function HeadToHead({ home, away, currentId }: { home: { id: string; name: string }; away: { id: string; name: string }; currentId: string }) {
  const a = oldbId(home.id), b = oldbId(away.id)
  const { data } = useQuery({
    queryKey: ['h2h', a, b],
    enabled: !!a && !!b,
    queryFn: async () => (await fetch(`https://api.openligadb.de/getmatchdata/${a}/${b}`, { headers: { Accept: 'application/json' } })).json() as Promise<OMatch[]>,
    staleTime: 60 * 60_000,
  })
  const games = (data ?? [])
    .filter((m) => m.matchIsFinished && `oldb:match:${m.matchID}` !== currentId && m.matchResults.length)
    .map((m) => {
      const r = m.matchResults.find((x) => x.resultTypeID === 2) ?? m.matchResults.at(-1)!
      const homeIsT1 = String(m.team1.teamId) === a
      return { id: m.matchID, when: new Date(m.matchDateTimeUTC), league: m.leagueName.replace('Fußball-', ''), h: homeIsT1 ? r.pointsTeam1 : r.pointsTeam2, g: homeIsT1 ? r.pointsTeam2 : r.pointsTeam1, homeAtHome: homeIsT1 }
    })
    .sort((x, y) => y.when.getTime() - x.when.getTime())
  if (!games.length) return null
  const w = games.filter((x) => x.h > x.g).length, l = games.filter((x) => x.h < x.g).length, d = games.length - w - l
  return (
    <Section title={`Direktvergleich (${games.length} Spiele)`}>
      <div className="grid grid-cols-3 px-4 py-3 text-center">
        {[[w, home.name], [d, 'Unentschieden'], [l, away.name]].map(([n, label]) => (
          <div key={String(label)}>
            <div className="text-2xl font-bold tabular-nums">{n}</div>
            <div className="truncate text-[11px] text-[var(--color-muted)]">{label}</div>
          </div>
        ))}
      </div>
      {games.slice(0, 5).map((x) => (
        <div key={x.id} className="flex min-h-[44px] items-center gap-3 px-4 text-sm">
          <span className="w-20 shrink-0 tabular-nums text-[var(--color-muted)]">{date.format(x.when)}</span>
          <span className="min-w-0 flex-1 truncate text-[var(--color-muted)]">{x.league} · bei {x.homeAtHome ? home.name : away.name}</span>
          <span className="font-semibold tabular-nums">{x.h}:{x.g}</span>
        </div>
      ))}
    </Section>
  )
}
