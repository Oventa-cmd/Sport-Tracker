import { useQuery } from '@tanstack/react-query'
import type { EventWithTeams } from '../domain/types'
import { isConfigured, supabase } from './supabase'
import { demoEvents } from './demo'
import { endOfDay, startOfDay } from '../lib/date'

// Spiele eines Tages, inkl. Wettbewerb und Teams.
// Läuft ein Spiel, wird alle 60 s neu geladen (Live-Stand).
export function useEventsOn(day: Date) {
  return useQuery({
    queryKey: ['events', startOfDay(day).toISOString()],
    queryFn: async (): Promise<EventWithTeams[]> => {
      if (!isConfigured || !supabase) return demoEvents
      const { data, error } = await supabase
        .from('event_view')
        .select('*')
        .gte('start_time', startOfDay(day).toISOString())
        .lte('start_time', endOfDay(day).toISOString())
        .order('start_time')
      if (error) throw error
      return data as EventWithTeams[]
    },
    refetchInterval: (q) =>
      q.state.data?.some((e) => e.status === 'live') ? 60_000 : 5 * 60_000,
  })
}
