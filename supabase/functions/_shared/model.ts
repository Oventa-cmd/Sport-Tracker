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
  kind: 'club' | 'national'; country: string | null; logo_url: string | null
}
export interface EventRow {
  id: string; season_id: string; round: string | null; start_time: string
  status: 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled'
  minute: number | null; venue: string | null; updated_at: string
  time_confirmed: boolean
}
export interface ParticipantRow {
  event_id: string; team_id: string; role: 'home' | 'away'; score: number | null
}
export interface IncidentRow {
  id: string; event_id: string; team_id: string | null; minute: number | null
  type: 'goal' | 'own_goal' | 'penalty'; player: string | null; details: Record<string, unknown> | null
}
export interface StandingRow {
  season_id: string; team_id: string; rank: number; played: number; won: number
  drawn: number; lost: number; goals_for: number; goals_against: number; points: number
}

export interface SyncBatch {
  competitions: CompetitionRow[]
  seasons: SeasonRow[]
  teams: TeamRow[]
  events: EventRow[]
  participants: ParticipantRow[]
  incidents: IncidentRow[]
  standings: StandingRow[]
}
