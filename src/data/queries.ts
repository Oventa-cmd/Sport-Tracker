import { useQuery } from '@tanstack/react-query'
import type { Competition, EventWithTeams, Team } from '../domain/types'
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
    queryFn: async (): Promise<TeamLite | null> => {
      if (!supabase) return null
      const { data, error } = await supabase
        .from('team')
        .select('id, name, short_name, logo_url')
        .eq('id', teamId)
        .maybeSingle()
      if (error) throw error
      return data as TeamLite | null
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

export { isConfigured }
