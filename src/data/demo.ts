import type { EventWithTeams } from '../domain/types'

// Beispieldaten, damit die Oberfläche ohne Supabase testbar ist.
function at(hour: number, minute = 0): string {
  const d = new Date()
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const bl1 = { id: 'demo-bl1', name: '1. Bundesliga', short_name: 'BL', logo_url: null, sort_order: 10 }
const bl3 = { id: 'demo-bl3', name: '3. Liga', short_name: '3L', logo_url: null, sort_order: 30 }

const team = (id: string, name: string, short: string, score: number | null = null) => ({
  id, name, short_name: short, logo_url: null, score,
})

export const demoEvents: EventWithTeams[] = [
  {
    id: 'd1', season_id: 's1', round: '13. Spieltag', start_time: at(15, 30), status: 'finished',
    minute: null, venue: null, updated_at: at(17, 20), time_confirmed: true, competition: bl1,
    home: team('t1', 'FC Bayern München', 'FCB', 3), away: team('t2', 'Borussia Dortmund', 'BVB', 1),
  },
  {
    id: 'd2', season_id: 's1', round: '13. Spieltag', start_time: new Date(Date.now() - 80 * 60_000).toISOString(), status: 'live',
    minute: 67, venue: null, updated_at: at(19, 40), time_confirmed: true, competition: bl1,
    home: team('t3', 'VfB Stuttgart', 'VFB', 1), away: team('t4', 'Bayer 04 Leverkusen', 'B04', 1),
  },
  {
    id: 'd3', season_id: 's3', round: '16. Spieltag', start_time: at(20, 0), status: 'scheduled',
    minute: null, venue: null, updated_at: at(10), time_confirmed: true, competition: bl3,
    home: team('t5', 'TSV 1860 München', '1860'), away: team('t6', 'Hansa Rostock', 'FCH'),
  },
]
