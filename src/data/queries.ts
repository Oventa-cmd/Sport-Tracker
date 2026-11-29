import { useQuery } from '@tanstack/react-query'
import type { Competition, EventIncident, EventWithTeams, RaceResult, StandingRow, Team, TopScorer } from '../domain/types'
import { isConfigured, supabase } from './supabase'
import { demoEvents } from './demo'
import { endOfDay, startOfDay } from '../lib/date'

type TeamLite = Pick<Team, 'id' | 'name' | 'short_name' | 'logo_url'>

// Läuft ein Spiel, alle 60 s neu laden, sonst alle 5 Minuten
const liveInterval = (events?: EventWithTeams[]) =>
  events?.some((e) => e.status === 'live') ? 60_000 : 5 * 60_000

// Spiele eines Tages, inkl. Wettbewerb und Teams
export function useEventsOn(day: Date) {
  return useQuery({
    queryKey: ['events', startOfDay(day).toISOString()],
    queryFn: async (): Promise<EventWithTeams[]> => {
      if (!supabase) return demoEvents
      const { data, error } = await supabase
        .from('event_view')
        .select('*')
        .gte('start_time', startOfDay(day).toISOString())
        .lte('start_time', endOfDay(day).toISOString())
        .order('start_time')
      if (error) throw error
      return data as EventWithTeams[]
    },
    refetchInterval: (q) => liveInterval(q.state.data),
  })
}

// An welchen Tagen gibt es Spiele (und mit Favoriten)? Für die Punkte in der Tagesleiste.
export function useMatchDays(from: Date, to: Date) {
  return useQuery({
    queryKey: ['match-days', startOfDay(from).toISOString(), endOfDay(to).toISOString()],
    queryFn: async (): Promise<{ id: string; start_time: string; team_ids: string[] }[]> => {
      if (!supabase) return demoEvents.map((e) => ({ id: e.id, start_time: e.start_time, team_ids: [e.home?.id, e.away?.id].filter(Boolean) as string[] }))
      const { data, error } = await supabase
        .from('event_view')
        .select('id,start_time,home,away')
        .gte('start_time', startOfDay(from).toISOString())
        .lte('start_time', endOfDay(to).toISOString())
      if (error) throw error
      return (data as Pick<EventWithTeams, 'id' | 'start_time' | 'home' | 'away'>[]).map((e) => ({
        id: e.id, start_time: e.start_time, team_ids: [e.home?.id, e.away?.id].filter(Boolean) as string[],
      }))
    },
    staleTime: 10 * 60_000,
  })
}

// Nächster Tag nach `day`, an dem gespielt wird (für "Keine Spiele"-Hinweis)
export function useNextMatchDay(day: Date, enabled: boolean, idPrefix = '') {
  return useQuery({
    queryKey: ['next-match-day', idPrefix, startOfDay(day).toISOString()],
    enabled: enabled && !!supabase,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase!
        .from('event_view').select('start_time')
        .gt('start_time', endOfDay(day).toISOString())
        .like('id', `${idPrefix}%`)
        .order('start_time').limit(1)
      if (error) throw error
      return (data?.[0]?.start_time as string | undefined) ?? null
    },
    staleTime: 10 * 60_000,
  })
}

// Alle Wettbewerbe
export function useCompetitions() {
  return useQuery({
    queryKey: ['competitions'],
    queryFn: async (): Promise<Competition[]> => {
      if (!supabase) return []
      const { data, error } = await supabase.from('competition').select('*').order('sort_order')
      if (error) throw error
      return data as Competition[]
    },
    staleTime: 60 * 60_000,
  })
}

// Teams eines Wettbewerbs
export function useCompetitionTeams(competitionId: string) {
  return useQuery({
    queryKey: ['competition-teams', competitionId],
    queryFn: async (): Promise<TeamLite[]> => {
      if (!supabase) return []
      const { data, error } = await supabase
        .from('competition_team')
        .select('id, name, short_name, logo_url')
        .eq('competition_id', competitionId)
        .order('name')
      if (error) throw error
      return data as TeamLite[]
    },
    staleTime: 60 * 60_000,
  })
}

// Ein Team
export function useTeam(teamId: string) {
  return useQuery({
    queryKey: ['team', teamId],
    queryFn: async (): Promise<(TeamLite & Pick<Team, 'kind' | 'country'>) | null> => {
      if (!supabase) return null
      const { data, error } = await supabase
        .from('team')
        .select('id, name, short_name, logo_url, kind, country')
        .eq('id', teamId)
        .maybeSingle()
      if (error) throw error
      return data as (TeamLite & Pick<Team, 'kind' | 'country'>) | null
    },
    staleTime: 60 * 60_000,
  })
}

// Alle Spiele eines oder mehrerer Teams (Spielplan), chronologisch
export function useTeamEvents(teamIds: string[]) {
  return useQuery({
    queryKey: ['team-events', [...teamIds].sort()],
    enabled: teamIds.length > 0,
    queryFn: async (): Promise<EventWithTeams[]> => {
      if (!supabase) return demoEvents
      const { data, error } = await supabase
        .from('team_event')
        .select('*')
        .in('team_id', teamIds)
        .order('start_time')
      if (error) throw error
      // Spielen zwei Favoriten gegeneinander, kommt das Spiel doppelt: entfernen
      const seen = new Set<string>()
      return (data as EventWithTeams[]).filter((e) => !seen.has(e.id) && seen.add(e.id))
    },
    refetchInterval: (q) => liveInterval(q.state.data),
  })
}

// Teamsuche (ab 2 Zeichen)
export function useTeamSearch(term: string) {
  const q = term.trim()
  return useQuery({
    queryKey: ['team-search', q],
    enabled: q.length >= 2,
    queryFn: async (): Promise<TeamLite[]> => {
      if (!supabase) return []
      const { data, error } = await supabase
        .from('team')
        .select('id, name, short_name, logo_url')
        .ilike('name', `%${q.replace(/[%_]/g, '')}%`)
        .order('name')
        .limit(20)
      if (error) throw error
      return data as TeamLite[]
    },
    staleTime: 60 * 60_000,
  })
}

// Tabelle eines Wettbewerbs
export function useStandings(competitionId: string) {
  return useQuery({
    queryKey: ['standings', competitionId],
    queryFn: async (): Promise<StandingRow[]> => {
      if (!supabase) return []
      const { data, error } = await supabase
        .from('standing_view')
        .select('*')
        .eq('competition_id', competitionId)
        .order('rank')
      if (error) throw error
      return data as StandingRow[]
    },
    refetchInterval: 5 * 60_000,
  })
}

// Tabellenplätze eines Teams (alle Wettbewerbe mit Tabelle)
export function useTeamStandings(teamId: string) {
  return useQuery({
    queryKey: ['team-standings', teamId],
    queryFn: async (): Promise<StandingRow[]> => {
      if (!supabase) return []
      const { data, error } = await supabase.from('standing_view').select('*').eq('team_id', teamId)
      if (error) throw error
      return data as StandingRow[]
    },
    refetchInterval: 5 * 60_000,
  })
}

// Torjäger eines Wettbewerbs
export function useTopScorers(competitionId: string) {
  return useQuery({
    queryKey: ['scorers', competitionId],
    queryFn: async (): Promise<TopScorer[]> => {
      if (!supabase) return []
      const { data, error } = await supabase
        .from('top_scorer')
        .select('*')
        .eq('competition_id', competitionId)
        .order('goals', { ascending: false })
        .order('player')
        .limit(30)
      if (error) throw error
      return data as TopScorer[]
    },
    refetchInterval: 5 * 60_000,
  })
}

// Ein Spiel mit Ereignissen (Live-Ticker)
export function useEvent(eventId: string) {
  return useQuery({
    queryKey: ['event', eventId],
    queryFn: async (): Promise<{ event: EventWithTeams | null; incidents: EventIncident[] }> => {
      if (!supabase) return { event: demoEvents.find((e) => e.id === eventId) ?? null, incidents: [] }
      const [ev, inc] = await Promise.all([
        supabase.from('event_view').select('*').eq('id', eventId).maybeSingle(),
        supabase.from('event_incident').select('*').eq('event_id', eventId).order('minute'),
      ])
      if (ev.error) throw ev.error
      if (inc.error) throw inc.error
      return { event: ev.data as EventWithTeams | null, incidents: inc.data as EventIncident[] }
    },
    // Live: alle 30 s, sonst alle 5 Minuten
    refetchInterval: (q) => (q.state.data?.event?.status === 'live' ? 30_000 : 5 * 60_000),
  })
}

// Ergebnisliste eines Rennens
export function useRaceResults(eventId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['race-results', eventId],
    enabled: enabled && !!supabase,
    queryFn: async (): Promise<RaceResult[]> => {
      const { data, error } = await supabase!.from('event_result').select('*').eq('event_id', eventId)
        .order('position', { ascending: true, nullsFirst: false })
      if (error) throw error
      return data as RaceResult[]
    },
    staleTime: 5 * 60_000,
  })
}

// Alle Rennen/Spiele eines Wettbewerbs (aktuelle Saison), chronologisch
export function useCompetitionEvents(competitionId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['competition-events', competitionId],
    enabled: enabled && !!supabase,
    queryFn: async (): Promise<EventWithTeams[]> => {
      const { data, error } = await supabase!.from('event_view').select('*')
        .eq('competition->>id', competitionId).order('start_time')
      if (error) throw error
      return data as EventWithTeams[]
    },
    refetchInterval: (q) => liveInterval(q.state.data),
  })
}

export { isConfigured }

// Streckenlayouts (SVG-Pfad je Rennort), selten geändert
export interface Track { venue: string; path: string; length_m: number | null }
export function useTracks() {
  return useQuery({
    queryKey: ['tracks'],
    enabled: !!supabase,
    queryFn: async (): Promise<Map<string, Track>> => {
      const { data, error } = await supabase!.from('track').select('venue,path,length_m')
      if (error) throw error
      return new Map((data as Track[]).map((t) => [t.venue, t]))
    },
    staleTime: 24 * 60 * 60_000,
  })
}

// Mehrere Spiele per ID (z. B. für die Tipp-Übersicht)
export function useEventsByIds(ids: string[]) {
  return useQuery({
    queryKey: ['events-by-id', [...ids].sort()],
    enabled: ids.length > 0 && !!supabase,
    queryFn: async (): Promise<EventWithTeams[]> => {
      const { data, error } = await supabase!.from('event_view').select('*').in('id', ids).order('start_time', { ascending: false })
      if (error) throw error
      return data as EventWithTeams[]
    },
    refetchInterval: (q) => liveInterval(q.state.data),
  })
}
