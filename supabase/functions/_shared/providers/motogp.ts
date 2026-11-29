// MotoGP über die öffentliche Ergebnis-API von motogp.com (kein Schlüssel).
// Bereits gespeicherte Rennen mit Ergebnis werden nicht erneut geladen.
import { emptyBatch, raceStatus, sleep, type SyncBatch, type TeamRow } from '../model.ts'

const BASE = 'https://api.motogp.pulselive.com/motogp/v1/results'
const COMP = 'motogp:wc'

interface Season { id: string; year: number; current: boolean }
interface Category { id: string; name: string }
interface Ev { id: string; name: string; test: boolean; date_start: string; date_end: string; circuit?: { name: string; place: string }; country?: { name: string } }
interface Session { id: string; type: string; number: number | null; date: string; status: string }
interface Rider { full_name: string; number?: number; riders_api_uuid?: string; id: string; country?: { iso: string; name: string } }
interface ClassRow { position: number | null; points: number | null; time?: string; status?: string; total_laps?: number; rider: Rider; team?: { name: string }; constructor?: { name: string }; gap?: { first?: string; lap?: string } }
interface StandRow { position: number; points: number; race_wins?: number; rider: Rider; team?: { name: string }; constructor?: { name: string } }

async function get<T>(path: string): Promise<T> {
  await sleep(150)
  const res = await fetch(BASE + path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`MotoGP ${path}: HTTP ${res.status}`)
  return res.json() as Promise<T>
}

const riderId = (r: Rider) => `motogp:rider:${r.riders_api_uuid ?? r.id}`
const title = (s: string) => s.toLowerCase().replace(/(^|\s|-)\S/g, (c) => c.toUpperCase()).replace(/\bOf\b/g, 'of').replace(/\bDe\b/g, 'de').replace(/\bThe\b/g, 'the')

// Ländernamen der GP auf Deutsch (der Rest bleibt wie geliefert)
const gpDe: Record<string, string> = {
  THAILAND: 'Thailand', BRAZIL: 'Brasilien', 'THE UNITED STATES': 'USA', 'THE AMERICAS': 'USA', SPAIN: 'Spanien', FRANCE: 'Frankreich',
  CATALONIA: 'Katalonien', ITALY: 'Italien', HUNGARY: 'Ungarn', CZECHIA: 'Tschechien', 'THE NETHERLANDS': 'Niederlande',
  GERMANY: 'Deutschland', 'GREAT BRITAIN': 'Großbritannien', ARAGON: 'Aragón', 'SAN MARINO': 'San Marino', AUSTRIA: 'Österreich',
  JAPAN: 'Japan', INDONESIA: 'Indonesien', AUSTRALIA: 'Australien', MALAYSIA: 'Malaysia', QATAR: 'Katar', PORTUGAL: 'Portugal',
  VALENCIA: 'Valencia', ARGENTINA: 'Argentinien', 'SOLIDARITY': 'Solidarity', INDIA: 'Indien', KAZAKHSTAN: 'Kasachstan',
}
export function motoGpName(name: string): string {
  const m = name.trim().match(/^GRAND PRIX (?:OF |DE |DE LA |DI )?(.+)$/)
  if (!m) return title(name.trim())
  return `GP ${gpDe[m[1]] ?? title(m[1])}`
}

// known: Rennen (unsere IDs), die schon mit Ergebnis gespeichert sind
export async function fetchMotoGP(known: Set<string>, now = new Date()): Promise<SyncBatch> {
  const b = emptyBatch()
  const seasons = await get<Season[]>('/seasons')
  const season = seasons.find((s) => s.current) ?? seasons[0]
  const seasonId = `${COMP}:${season.year}`
  b.competitions.push({ id: COMP, sport_id: 'motogp', name: 'MotoGP', short_name: 'MotoGP', type: 'series', country: null, logo_url: null, sort_order: 110 })
  b.seasons.push({ id: seasonId, competition_id: COMP, label: String(season.year), is_current: true })

  const cats = await get<Category[]>(`/categories?seasonUuid=${season.id}`)
  const cat = cats.find((c) => c.name.startsWith('MotoGP'))
  if (!cat) throw new Error('MotoGP-Klasse nicht gefunden')

  const events = (await get<Ev[]>(`/events?seasonUuid=${season.id}`)).filter((e) => !e.test)
    .sort((a, b) => a.date_start.localeCompare(b.date_start))
  const teams = new Map<string, TeamRow>()
  const addRider = (r: Rider) => teams.set(riderId(r), {
    id: riderId(r), sport_id: 'motogp', name: r.full_name, short_name: r.number != null ? `#${r.number}` : null,
    kind: 'driver', country: r.country?.name ?? null, logo_url: null,
  })

  for (const [i, ev] of events.entries()) {
    const round = `${motoGpName(ev.name)} · Lauf ${i + 1}`
    const venue = ev.circuit ? `${ev.circuit.name}, ${ev.circuit.place}` : null
    const ids = { race: `motogp:${ev.id}:race`, sprint: `motogp:${ev.id}:sprint` }
    if (known.has(ids.race)) continue // schon komplett gespeichert

    const sessions = await get<Session[]>(`/sessions?eventUuid=${ev.id}&categoryUuid=${cat.id}`)
    const bySession = { race: sessions.find((s) => s.type === 'RAC'), sprint: sessions.find((s) => s.type === 'SPR') }
    for (const kind of ['sprint', 'race'] as const) {
      const s = bySession[kind]
      const id = ids[kind]
      // Ohne Zeitplan: Rennen am letzten Tag, 14 Uhr, als Platzhalter
      const start = s?.date ? new Date(s.date).toISOString() : kind === 'race' ? new Date(`${ev.date_end}T13:00:00Z`).toISOString() : null
      if (!start) continue
      let rows: ClassRow[] = []
      if (s && s.status === 'FINISHED' && !known.has(id)) {
        rows = (await get<{ classification: ClassRow[] }>(`/session/${s.id}/classification?test=false`)).classification ?? []
      }
      b.events.push({
        id, season_id: seasonId, round, start_time: start,
        status: known.has(id) ? 'finished' : raceStatus(start, rows.length > 0, kind === 'race' ? 60 : 30, now.getTime()),
        minute: null, venue, updated_at: now.toISOString(), time_confirmed: !!s?.date, session: kind,
      })
      for (const r of rows) {
        addRider(r.rider)
        b.participants.push({
          event_id: id, team_id: riderId(r.rider), role: 'participant', score: r.points ?? 0, position: r.position ?? null,
          details: {
            team: r.team?.name ?? null, bike: r.constructor?.name ?? null, time: r.time ?? null, status: r.status ?? null,
            gap: r.gap?.first && r.gap.first !== '0.000' ? `+${r.gap.first}` : null, laps: r.total_laps ?? null, points: r.points ?? 0,
          },
        })
      }
    }
  }

  const st = await get<{ classification: StandRow[] }>(`/standings?seasonUuid=${season.id}&categoryUuid=${cat.id}`)
  for (const r of st.classification ?? []) {
    addRider(r.rider)
    b.standings.push({
      season_id: seasonId, team_id: riderId(r.rider), rank: r.position, played: 0, won: r.race_wins ?? 0, drawn: 0, lost: 0,
      goals_for: 0, goals_against: 0, points: Math.round(r.points), details: { team: r.team?.name ?? null, bike: r.constructor?.name ?? null, points: r.points },
    })
  }

  b.teams = [...teams.values()]
  return b
}
