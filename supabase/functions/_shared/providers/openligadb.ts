// Adapter für OpenLigaDB (https://api.openligadb.de), kostenlos, ohne API-Key.
// Lizenz ODbL: In der App muss OpenLigaDB als Quelle genannt werden.
import type { SyncBatch, TeamRow } from '../model.ts'

const BASE = 'https://api.openligadb.de'

// Welche OpenLigaDB-Ligen wir laden
export const OLDB_COMPETITIONS = [
  { shortcut: 'bl1', name: '1. Bundesliga', short: 'BL', type: 'league', order: 10, table: true },
  { shortcut: 'bl2', name: '2. Bundesliga', short: '2BL', type: 'league', order: 20, table: true },
  { shortcut: 'bl3', name: '3. Liga', short: '3L', type: 'league', order: 30, table: true },
  { shortcut: 'dfb', name: 'DFB-Pokal', short: 'DFB', type: 'cup', order: 40, table: false },
] as const

interface OTeam { teamId: number; teamName: string; shortName: string; teamIconUrl: string | null }
interface OResult { resultTypeID: number; pointsTeam1: number; pointsTeam2: number }
interface OGoal {
  goalID: number; scoreTeam1: number; scoreTeam2: number; matchMinute: number | null
  goalGetterName: string | null; isPenalty: boolean; isOwnGoal: boolean
}
interface OMatch {
  matchID: number; matchDateTimeUTC: string; matchIsFinished: boolean
  team1: OTeam; team2: OTeam; matchResults: OResult[]; goals: OGoal[]
  group: { groupName: string } | null
  location: { locationCity: string | null; locationStadium: string | null } | null
}
interface OTableRow {
  teamInfoId: number; teamName: string; shortName: string; teamIconUrl: string | null
  points: number; goals: number; opponentGoals: number; matches: number
  won: number; draw: number; lost: number
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`OpenLigaDB ${path}: HTTP ${res.status}`)
  return res.json() as Promise<T>
}

// Saisonstart im Juli: Im November 2026 läuft die Saison "2026" (= 2026/27)
export function currentSeasonYear(now = new Date()): number {
  return now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
}

const teamId = (id: number) => `oldb:team:${id}`

function toTeam(t: OTeam): TeamRow {
  return {
    id: teamId(t.teamId), sport_id: 'football', name: t.teamName,
    short_name: t.shortName || null, kind: 'club', country: 'DE', logo_url: t.teamIconUrl || null,
  }
}

// OpenLigaDB kennt kein "live". Wir schätzen: angepfiffen, nicht beendet, < 3 h her.
function liveState(m: OMatch, now: number): { status: 'scheduled' | 'live' | 'finished'; minute: number | null } {
  if (m.matchIsFinished) return { status: 'finished', minute: null }
  const kickoff = Date.parse(m.matchDateTimeUTC)
  const elapsed = Math.floor((now - kickoff) / 60_000)
  if (elapsed < 0) return { status: 'scheduled', minute: null }
  if (elapsed > 180) return { status: 'finished', minute: null }
  // Schätzung: 1. Halbzeit ca. 47 min inkl. Nachspielzeit, 15 min Pause,
  // 2. Halbzeit ab ca. 62 min nach Anstoß. Obergrenze 90 (Anzeige "90+").
  const minute = elapsed <= 45 ? elapsed : elapsed < 62 ? 45 : 45 + (elapsed - 62) + 1
  return { status: 'live', minute: Math.max(1, Math.min(minute, 90)) }
}

export async function fetchOpenLigaDB(now = new Date()): Promise<SyncBatch> {
  const year = currentSeasonYear(now)
  const batch: SyncBatch = {
    competitions: [], seasons: [], teams: [], events: [], participants: [], incidents: [], standings: [],
  }
  const teams = new Map<string, TeamRow>()

  for (const c of OLDB_COMPETITIONS) {
    const competitionId = `oldb:${c.shortcut}`
    const seasonId = `${competitionId}:${year}`
    batch.competitions.push({
      id: competitionId, sport_id: 'football', name: c.name, short_name: c.short,
      type: c.type, country: 'DE', logo_url: null, sort_order: c.order,
    })
    batch.seasons.push({
      id: seasonId, competition_id: competitionId,
      label: `${year}/${String(year + 1).slice(2)}`, is_current: true,
    })

    const matches = await get<OMatch[]>(`/getmatchdata/${c.shortcut}/${year}`)

    // Noch nicht terminierte Spieltage erkennen: Alle (mind. 3) offenen Spiele
    // eines Spieltags haben dieselbe Platzhalter-Anstoßzeit.
    const roundTimes = new Map<string, { n: number; times: Set<string> }>()
    for (const m of matches) {
      if (m.matchIsFinished) continue
      const key = m.group?.groupName ?? ''
      const r = roundTimes.get(key) ?? { n: 0, times: new Set<string>() }
      r.n++
      r.times.add(m.matchDateTimeUTC)
      roundTimes.set(key, r)
    }
    const isPlaceholder = (m: OMatch) => {
      const r = roundTimes.get(m.group?.groupName ?? '')
      return !m.matchIsFinished && !!r && r.n >= 3 && r.times.size === 1
    }
    for (const m of matches) {
      const eventId = `oldb:match:${m.matchID}`
      const { status, minute } = liveState(m, now.getTime())
      // resultTypeID 2 = Endergebnis; sonst letzter Torstand
      const final = m.matchResults.find((r) => r.resultTypeID === 2)
      const lastGoal = m.goals.at(-1)
      const score1 = final?.pointsTeam1 ?? lastGoal?.scoreTeam1 ?? (status === 'scheduled' ? null : 0)
      const score2 = final?.pointsTeam2 ?? lastGoal?.scoreTeam2 ?? (status === 'scheduled' ? null : 0)

      for (const t of [m.team1, m.team2]) teams.set(teamId(t.teamId), toTeam(t))
      batch.events.push({
        id: eventId, season_id: seasonId, round: m.group?.groupName ?? null,
        start_time: new Date(m.matchDateTimeUTC).toISOString(), status, minute,
        venue: m.location?.locationStadium ?? m.location?.locationCity ?? null,
        updated_at: now.toISOString(),
        time_confirmed: status !== 'scheduled' || !isPlaceholder(m),
      })
      batch.participants.push(
        { event_id: eventId, team_id: teamId(m.team1.teamId), role: 'home', score: score1 },
        { event_id: eventId, team_id: teamId(m.team2.teamId), role: 'away', score: score2 },
      )

      let prev = { a: 0, b: 0 }
      for (const g of m.goals) {
        // Welches Team hat getroffen? Der Zähler, der gestiegen ist.
        const scorer = g.scoreTeam1 > prev.a ? m.team1 : m.team2
        prev = { a: g.scoreTeam1, b: g.scoreTeam2 }
        batch.incidents.push({
          id: `oldb:goal:${g.goalID}`, event_id: eventId, team_id: teamId(scorer.teamId),
          minute: g.matchMinute, type: g.isOwnGoal ? 'own_goal' : g.isPenalty ? 'penalty' : 'goal',
          player: g.goalGetterName, details: { score: `${g.scoreTeam1}:${g.scoreTeam2}` },
        })
      }
    }

    if (c.table) {
      const table = await get<OTableRow[]>(`/getbltable/${c.shortcut}/${year}`)
      table.forEach((r, i) => {
        if (!teams.has(teamId(r.teamInfoId))) {
          teams.set(teamId(r.teamInfoId), toTeam({
            teamId: r.teamInfoId, teamName: r.teamName, shortName: r.shortName, teamIconUrl: r.teamIconUrl,
          }))
        }
        batch.standings.push({
          season_id: seasonId, team_id: teamId(r.teamInfoId), rank: i + 1, played: r.matches,
          won: r.won, drawn: r.draw, lost: r.lost, goals_for: r.goals,
          goals_against: r.opponentGoals, points: r.points,
        })
      })
    }
  }

  batch.teams = [...teams.values()]
  return batch
}
