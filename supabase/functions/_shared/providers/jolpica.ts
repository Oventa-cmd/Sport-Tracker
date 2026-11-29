// Formel 1 über Jolpica (Nachfolger der Ergast-API), kostenlos, ohne Schlüssel.
// Limit: 4 Anfragen/Sekunde, 500/Stunde. Wir brauchen ca. 10 pro Lauf.
import { emptyBatch, raceStatus, sleep, type SyncBatch, type TeamRow } from '../model.ts'

const BASE = 'https://api.jolpi.ca/ergast/f1'
const COMP = 'f1:wc'

interface Driver { driverId: string; code?: string; givenName: string; familyName: string; nationality?: string; permanentNumber?: string }
interface Constructor { constructorId: string; name: string; nationality?: string }
interface Result {
  position: string; positionText: string; points: string; grid?: string; laps?: string; status: string
  Driver: Driver; Constructor: Constructor; Time?: { time: string }
}
interface Race {
  season: string; round: string; raceName: string; date: string; time?: string
  Circuit: { circuitName: string; Location: { locality: string; country: string } }
  Sprint?: { date: string; time?: string }
  Results?: Result[]; SprintResults?: Result[]
}

async function get<T>(path: string): Promise<T> {
  await sleep(300) // höflich bleiben (max. 4/s)
  const res = await fetch(BASE + path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Jolpica ${path}: HTTP ${res.status}`)
  return ((await res.json()) as { MRData: T }).MRData
}

// Alle Seiten einer Ergebnisliste holen (max. 100 pro Seite)
async function allRaces(path: string, key: 'Results' | 'SprintResults'): Promise<Race[]> {
  const byRound = new Map<string, Race>()
  for (let offset = 0; offset < 2000; offset += 100) {
    const d = await get<{ total: string; RaceTable: { Races: Race[] } }>(`${path}?limit=100&offset=${offset}`)
    for (const r of d.RaceTable.Races) {
      const prev = byRound.get(r.round)
      if (prev) prev[key] = [...(prev[key] ?? []), ...(r[key] ?? [])]
      else byRound.set(r.round, r)
    }
    if (offset + 100 >= Number(d.total)) break
  }
  return [...byRound.values()]
}

const iso = (date: string, time?: string) => new Date(`${date}T${time ?? '12:00:00Z'}`).toISOString()
const driverId = (d: Driver) => `f1:driver:${d.driverId}`
const teamId = (c: Constructor) => `f1:team:${c.constructorId}`

// Deutsche Namen für die Grand Prix (Rest bleibt englisch)
const gpDe: Record<string, string> = {
  Australian: 'Australien', Chinese: 'China', Japanese: 'Japan', Bahrain: 'Bahrain', 'Saudi Arabian': 'Saudi-Arabien',
  Miami: 'Miami', 'Emilia Romagna': 'Emilia-Romagna', Monaco: 'Monaco', Spanish: 'Spanien', 'Barcelona-Catalunya': 'Barcelona',
  Canadian: 'Kanada', Austrian: 'Österreich', British: 'Großbritannien', Belgian: 'Belgien', Hungarian: 'Ungarn',
  Dutch: 'Niederlande', Italian: 'Italien', Azerbaijan: 'Aserbaidschan', Singapore: 'Singapur', 'United States': 'USA',
  'Mexico City': 'Mexiko', Brazilian: 'Brasilien', 'São Paulo': 'São Paulo', 'Las Vegas': 'Las Vegas', Qatar: 'Katar', 'Abu Dhabi': 'Abu Dhabi',
  Madrid: 'Madrid', Portuguese: 'Portugal', Turkish: 'Türkei', French: 'Frankreich', German: 'Deutschland',
}
export function gpName(raceName: string): string {
  const key = raceName.replace(/ Grand Prix$/, '')
  return gpDe[key] ? `GP ${gpDe[key]}` : raceName
}

export async function fetchFormula1(now = new Date()): Promise<SyncBatch> {
  const b = emptyBatch()
  let year = now.getUTCFullYear()
  let sched = await get<{ RaceTable: { Races: Race[] } }>(`/${year}.json?limit=100`)
  if (sched.RaceTable.Races.length === 0) {
    year -= 1 // neuer Kalender noch nicht da: Vorjahr zeigen
    sched = await get<{ RaceTable: { Races: Race[] } }>(`/${year}.json?limit=100`)
  }
  const seasonId = `${COMP}:${year}`
  b.competitions.push({ id: COMP, sport_id: 'formula1', name: 'Formel 1', short_name: 'F1', type: 'series', country: null, logo_url: null, sort_order: 100 })
  b.seasons.push({ id: seasonId, competition_id: COMP, label: String(year), is_current: true })

  const results = new Map((await allRaces(`/${year}/results.json`, 'Results')).map((r) => [r.round, r.Results ?? []]))
  const sprints = new Map((await allRaces(`/${year}/sprint.json`, 'SprintResults')).map((r) => [r.round, r.SprintResults ?? []]))
  const teams = new Map<string, TeamRow>()
  const addDriver = (d: Driver) => teams.set(driverId(d), {
    id: driverId(d), sport_id: 'formula1', name: `${d.givenName} ${d.familyName}`, short_name: d.code ?? d.familyName.slice(0, 3).toUpperCase(),
    kind: 'driver', country: d.nationality ?? null, logo_url: null,
  })
  const addTeam = (c: Constructor) => teams.set(teamId(c), {
    id: teamId(c), sport_id: 'formula1', name: c.name, short_name: c.name.slice(0, 3).toUpperCase(),
    kind: 'constructor', country: c.nationality ?? null, logo_url: null,
  })

  for (const race of sched.RaceTable.Races) {
    const venue = `${race.Circuit.circuitName}, ${race.Circuit.Location.locality}`
    const sessions: { kind: 'race' | 'sprint'; start: string; res: Result[] }[] = [
      { kind: 'race', start: iso(race.date, race.time), res: results.get(race.round) ?? [] },
    ]
    if (race.Sprint) sessions.push({ kind: 'sprint', start: iso(race.Sprint.date, race.Sprint.time), res: sprints.get(race.round) ?? [] })
    for (const s of sessions) {
      const id = `f1:${year}:${race.round}:${s.kind}`
      b.events.push({
        id, season_id: seasonId, round: `${gpName(race.raceName)} · Lauf ${race.round}`, start_time: s.start,
        status: raceStatus(s.start, s.res.length > 0, s.kind === 'race' ? 120 : 45, now.getTime()),
        minute: null, venue, updated_at: now.toISOString(), time_confirmed: !!race.time, session: s.kind,
      })
      for (const r of s.res) {
        addDriver(r.Driver)
        addTeam(r.Constructor)
        const pos = /^\d+$/.test(r.positionText) ? Number(r.position) : null
        b.participants.push({
          event_id: id, team_id: driverId(r.Driver), role: 'participant', score: Math.round(Number(r.points)), position: pos,
          details: { team: r.Constructor.name, time: r.Time?.time ?? null, status: r.status, grid: r.grid ? Number(r.grid) : null, laps: r.laps ? Number(r.laps) : null, points: Number(r.points) },
        })
      }
    }
  }

  // WM-Stand Fahrer und Teams
  type DS = { position?: string; points: string; wins: string; Driver: Driver; Constructors: Constructor[] }
  type CS = { position?: string; points: string; wins: string; Constructor: Constructor }
  const ds = await get<{ StandingsTable: { StandingsLists: { round: string; DriverStandings: DS[] }[] } }>(`/${year}/driverstandings.json?limit=100`)
  const cs = await get<{ StandingsTable: { StandingsLists: { round: string; ConstructorStandings: CS[] }[] } }>(`/${year}/constructorstandings.json?limit=100`)
  const dl = ds.StandingsTable.StandingsLists[0]
  dl?.DriverStandings.forEach((r, i) => {
    addDriver(r.Driver)
    b.standings.push({
      season_id: seasonId, team_id: driverId(r.Driver), rank: Number(r.position ?? i + 1), played: Number(dl.round),
      won: Number(r.wins), drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: Math.round(Number(r.points)),
      details: { team: r.Constructors.at(-1)?.name ?? null, points: Number(r.points) },
    })
  })
  const cl = cs.StandingsTable.StandingsLists[0]
  cl?.ConstructorStandings.forEach((r, i) => {
    addTeam(r.Constructor)
    b.standings.push({
      season_id: seasonId, team_id: teamId(r.Constructor), rank: Number(r.position ?? i + 1), played: Number(cl.round),
      won: Number(r.wins), drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: Math.round(Number(r.points)),
      details: { points: Number(r.points) },
    })
  })

  b.teams = [...teams.values()]
  return b
}
