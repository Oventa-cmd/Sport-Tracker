// Zeilen, wie sie in die Datenbank geschrieben werden (siehe 0001_init.sql).
// Jeder Anbieter-Adapter liefert dieses Format.

export interface CompetitionRow {
  id: string; sport_id: string; name: string; short_name: string | null
  type: 'league' | 'cup' | 'tournament' | 'friendly' | 'series'
  country: string | null; logo_url: string | null; sort_order: number
}
export interface SeasonRow {
  id: string; competition_id: string; label: string; is_current: boolean
}
export interface TeamRow {
  id: string; sport_id: string; name: string; short_name: string | null
  kind: 'club' | 'national' | 'driver' | 'constructor'; country: string | null; logo_url: string | null
}
export interface EventRow {
  id: string; season_id: string; round: string | null; start_time: string
  status: 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled'
  minute: number | null; venue: string | null; updated_at: string
  time_confirmed: boolean
  session?: 'race' | 'sprint' | null // nur bei Rennen
}
export interface ParticipantRow {
  event_id: string; team_id: string; role: 'home' | 'away' | 'participant'; score: number | null
  position?: number | null; details?: Record<string, unknown> | null
}
export interface IncidentRow {
  id: string; event_id: string; team_id: string | null; minute: number | null
  type: 'goal' | 'own_goal' | 'penalty'; player: string | null; details: Record<string, unknown> | null
}
export interface StandingRow {
  season_id: string; team_id: string; rank: number; played: number; won: number
  drawn: number; lost: number; goals_for: number; goals_against: number; points: number
  details?: Record<string, unknown> | null
}

export const emptyBatch = (): SyncBatch => ({
  competitions: [], seasons: [], teams: [], events: [], participants: [], incidents: [], standings: [],
})

// Status eines Rennens: Ergebnis da = beendet; sonst nach Startzeit geschätzt
export function raceStatus(start: string, hasResult: boolean, durationMin: number, now = Date.now()): EventRow['status'] {
  if (hasResult) return 'finished'
  const elapsed = (now - Date.parse(start)) / 60_000
  if (elapsed < 0) return 'scheduled'
  return elapsed < durationMin ? 'live' : 'finished'
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface SyncBatch {
  competitions: CompetitionRow[]
  seasons: SeasonRow[]
  teams: TeamRow[]
  events: EventRow[]
  participants: ParticipantRow[]
  incidents: IncidentRow[]
  standings: StandingRow[]
}
