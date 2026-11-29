// Edge Function: liefert Spiele als Kalender (.ics).
//   ?event=<id>          ein Spiel (zum einmaligen Hinzufügen)
//   ?team=<id>           Spielplan eines Vereins (Abo, aktualisiert sich selbst)
//   ?teams=<id>,<id>,…   Spielplan mehrerer Vereine, z. B. aller Favoriten
// Öffentlich (verify_jwt = false), liefert nur öffentliche Spieldaten.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { buildCalendar, type IcsEvent } from '../_shared/ics.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

interface Row {
  id: string
  start_time: string
  status: string
  round: string | null
  venue: string | null
  updated_at: string
  time_confirmed: boolean
  competition: { name: string }
  home: { name: string; score: number | null } | null
  away: { name: string; score: number | null } | null
  session?: 'race' | 'sprint' | null
  sport_id?: string
  podium?: { name: string; position: number }[] | null
}

const icon: Record<string, string> = { formula1: '🏎️', motogp: '🏍️', darts: '🎯' }

// Rennen: "🏎️ Formel 1 · GP Abu Dhabi" (nach dem Rennen mit Sieger)
function raceIcs(r: Row): IcsEvent {
  const gp = r.round?.split(' · ')[0] ?? ''
  const winner = r.podium?.[0]?.name
  return {
    uid: `${r.id.replace(/[^a-zA-Z0-9]/g, '-')}@sport-tracker`,
    start: r.start_time,
    durationMinutes: r.session === 'sprint' ? 45 : 120,
    summary: `${icon[r.sport_id ?? ''] ?? '🏁'} ${r.competition.name} · ${gp}${r.session === 'sprint' ? ' (Sprint)' : ''}${winner ? ` – Sieger: ${winner}` : ''}`,
    description: [r.competition.name, r.round].filter(Boolean).join(' · '),
    location: r.venue,
    updated: r.updated_at,
  }
}

function toIcs(r: Row): IcsEvent {
  if (r.session) return raceIcs(r)
  const home = r.home?.name ?? 'offen'
  const away = r.away?.name ?? 'offen'
  const finished = r.status === 'finished' && r.home?.score != null && r.away?.score != null
  const summary = finished ? `${home} ${r.home!.score}:${r.away!.score} ${away}` : `${home} – ${away}`
  const status = r.status === 'postponed' ? ' (verlegt)' : r.status === 'cancelled' ? ' (abgesagt)' : ''
  return {
    uid: `${r.id.replace(/[^a-zA-Z0-9]/g, '-')}@sport-tracker`,
    start: r.start_time,
    durationMinutes: 115,
    summary: '⚽ ' + summary + status,
    description: [r.competition.name, r.round].filter(Boolean).join(' · '),
    location: r.venue,
    updated: r.updated_at,
  }
}

// Nur angesetzte Spiele in den Kalender. Platzhalter-Termine (Spieltag noch nicht
// terminiert) bleiben draußen und erscheinen im Abo, sobald sie angesetzt sind.
const isScheduled = (r: Row) => !(r.status === 'scheduled' && r.time_confirmed === false)

function fail(status: number, message: string) {
  return new Response(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}

Deno.serve(async (req) => {
  const url = new URL(req.url)
  const eventId = url.searchParams.get('event')
  const teamIds = (url.searchParams.get('teams') ?? url.searchParams.get('team') ?? '')
    .split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30)

  let rows: Row[] = []
  let name = 'Sport Tracker'

  if (eventId) {
    const { data, error } = await db.from('event_view').select('*').eq('id', eventId).limit(1)
    if (error) return fail(500, error.message)
    rows = data as Row[]
    if (rows.length === 0) return fail(404, 'Spiel nicht gefunden')
    name = rows[0].session ? rows[0].competition.name : name
    if (!isScheduled(rows[0])) return fail(409, 'Dieses Spiel ist noch nicht angesetzt.')
  } else if (teamIds.length > 0) {
    // Ab 30 Tage zurück, damit kürzliche Ergebnisse im Kalender bleiben
    const since = new Date(Date.now() - 30 * 864e5).toISOString()
    const { data, error } = await db.from('team_event').select('*')
      .in('team_id', teamIds).gte('start_time', since).order('start_time')
    if (error) return fail(500, error.message)
    const seen = new Set<string>()
    rows = (data as Row[]).filter((r) => isScheduled(r) && !seen.has(r.id) && seen.add(r.id))
    if (teamIds.length === 1) {
      const { data: t } = await db.from('team').select('name').eq('id', teamIds[0]).maybeSingle()
      name = t?.name ?? name
    } else {
      name = 'Meine Vereine'
    }
  } else {
    return fail(400, 'Parameter event, team oder teams fehlt')
  }

  const ics = buildCalendar(name, rows.map(toIcs))
  const filename = eventId ? 'spiel.ics' : 'spielplan.ics'
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control': 'public, max-age=900',
    },
  })
})
