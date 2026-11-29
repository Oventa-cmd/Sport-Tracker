// Generisches Datenmodell, gilt für alle Sportarten.
// Spiegelt die Tabellen in supabase/migrations/0001_init.sql.

export type SportId = 'football' | 'formula1' | 'motogp' | 'darts' | 'basketball' | 'handball'

export type CompetitionType = 'league' | 'cup' | 'tournament' | 'friendly' | 'series'

export interface Competition {
  id: string
  sport_id: SportId
  name: string
  short_name: string | null
  type: CompetitionType
  country: string | null
  logo_url: string | null
  sort_order: number
}

export interface Season {
  id: string
  competition_id: string
  label: string // z. B. "2026/27"
  starts_on: string | null
  ends_on: string | null
  is_current: boolean
}

export type TeamKind = 'club' | 'national' | 'driver' | 'constructor'

export interface Team {
  id: string
  sport_id: SportId
  name: string
  short_name: string | null
  kind: TeamKind
  country: string | null
  logo_url: string | null
}

export type EventStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled'

export interface SportEvent {
  id: string
  season_id: string
  round: string | null // Spieltag, Runde, Grand Prix …
  start_time: string // ISO, UTC
  status: EventStatus
  minute: number | null
  venue: string | null
  updated_at: string
  // false = Anstoßzeit ist nur ein Platzhalter, Spieltag noch nicht terminiert
  time_confirmed: boolean
  session?: 'race' | 'sprint' | null // nur bei Rennen
}

export type ParticipantRole = 'home' | 'away' | 'participant'

export interface EventParticipant {
  event_id: string
  team_id: string
  role: ParticipantRole
  score: number | null
  position: number | null // Platzierung (z. B. F1)
}

export type IncidentType = 'goal' | 'own_goal' | 'penalty' | 'yellow' | 'red' | 'substitution' | 'other'

export interface EventIncident {
  id: string
  event_id: string
  team_id: string | null
  minute: number | null
  type: IncidentType
  player: string | null
  details: Record<string, unknown> | null
}

export interface Standing {
  season_id: string
  team_id: string
  rank: number
  played: number
  won: number
  drawn: number
  lost: number
  goals_for: number
  goals_against: number
  points: number
}

// Zusammengesetzte Sicht für die Oberfläche
export interface EventWithTeams extends SportEvent {
  competition: Pick<Competition, 'id' | 'name' | 'short_name' | 'logo_url' | 'sort_order'>
  home: (Pick<Team, 'id' | 'name' | 'short_name' | 'logo_url'> & { score: number | null }) | null
  away: (Pick<Team, 'id' | 'name' | 'short_name' | 'logo_url'> & { score: number | null }) | null
  sport_id?: SportId
  podium?: { id: string; name: string; short_name: string | null; position: number }[] | null
}

export const isRace = (e: Pick<EventWithTeams, 'session'>) => !!e.session

// Ergebniszeile eines Rennens
export interface RaceResult {
  event_id: string
  team_id: string
  position: number | null
  points: number | null
  name: string
  short_name: string | null
  country: string | null
  logo_url: string | null
  details: { team?: string | null; bike?: string | null; time?: string | null; gap?: string | null; status?: string | null; grid?: number | null; laps?: number | null; points?: number } | null
}

export interface StandingRow extends Standing {
  competition_id: string
  name: string
  short_name: string | null
  logo_url: string | null
  kind?: TeamKind
  details?: { team?: string | null; bike?: string | null; points?: number } | null
}

export interface TopScorer {
  competition_id: string
  player: string
  team_id: string
  team_name: string
  short_name: string | null
  logo_url: string | null
  goals: number
  penalties: number
}
