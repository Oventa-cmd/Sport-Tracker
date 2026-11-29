import { useQuery } from '@tanstack/react-query'

// F1-Wochenende direkt von der Jolpica-API (öffentlich, ohne Schlüssel, CORS erlaubt)
const BASE = 'https://api.jolpi.ca/ergast/f1'

export interface Session { key: string; label: string; start: string }
export interface QualiRow { position: number; driverId: string; code: string; name: string; team: string; time: string }

const LABELS: [string, string][] = [
  ['FirstPractice', '1. Training'], ['SecondPractice', '2. Training'], ['ThirdPractice', '3. Training'],
  ['SprintQualifying', 'Sprint-Qualifying'], ['Sprint', 'Sprint'], ['Qualifying', 'Qualifying'],
]

type Slot = { date: string; time?: string }
const at = (s: Slot) => `${s.date}T${s.time ?? '00:00:00Z'}`

// Event-ID f1:2026:23:race -> Saison und Lauf
export function f1Round(eventId: string): { season: string; round: string } | null {
  const m = /^f1:(\d{4}):(\d+):/.exec(eventId)
  return m ? { season: m[1], round: m[2] } : null
}

export function useF1Weekend(eventId: string) {
  const r = f1Round(eventId)
  return useQuery({
    queryKey: ['f1-weekend', eventId],
    enabled: !!r,
    queryFn: async (): Promise<{ sessions: Session[]; quali: QualiRow[] }> => {
      const [sched, quali] = await Promise.all([
        fetch(`${BASE}/${r!.season}/${r!.round}.json`).then((x) => x.json()),
        fetch(`${BASE}/${r!.season}/${r!.round}/qualifying.json?limit=30`).then((x) => x.json()).catch(() => null),
      ])
      const race = sched?.MRData?.RaceTable?.Races?.[0] ?? {}
      const sessions: Session[] = LABELS.filter(([k]) => race[k]?.date).map(([k, label]) => ({ key: k, label, start: at(race[k]) }))
      if (race.date) sessions.push({ key: 'Race', label: 'Rennen', start: at(race) })
      sessions.sort((a, b) => a.start.localeCompare(b.start))
      const rows = quali?.MRData?.RaceTable?.Races?.[0]?.QualifyingResults ?? []
      return {
        sessions,
        quali: rows.map((q: { position: string; Q1?: string; Q2?: string; Q3?: string; Driver: { driverId: string; code?: string; givenName: string; familyName: string }; Constructor: { name: string } }) => ({
          position: Number(q.position), driverId: q.Driver.driverId, code: q.Driver.code ?? '',
          name: `${q.Driver.givenName} ${q.Driver.familyName}`, team: q.Constructor.name,
          time: q.Q3 || q.Q2 || q.Q1 || '',
        })),
      }
    },
    staleTime: 10 * 60_000,
  })
}
