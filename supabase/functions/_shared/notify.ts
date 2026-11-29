// Erkennt neue Ereignisse (Anpfiff, Tor, Abpfiff) und schickt Push an alle Geräte,
// die einen der beteiligten Vereine als Favorit haben oder genau dieses Spiel verfolgen.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { getVapidKeys, VAPID_SUBJECT } from './vapid.ts'
import { sendPush } from './webpush.ts'

interface Ev {
  id: string; status: string; start_time: string; round: string | null
  competition: { name: string }
  home: { id: string; name: string; short_name: string | null; score: number | null } | null
  away: { id: string; name: string; short_name: string | null; score: number | null } | null
  session: 'race' | 'sprint' | null
  podium: { id: string; name: string; position: number }[] | null
}
interface Inc { id: string; event_id: string; minute: number | null; type: string; player: string | null; details: { score?: string } | null }
interface Sub { endpoint: string; p256dh: string; auth: string; team_ids: string[]; event_ids: string[] | null; notify_kickoff: boolean; notify_goals: boolean; notify_final: boolean; notify_soon?: boolean | null }

type Kind = 'soon' | 'kickoff' | 'goal' | 'final'
interface Note { key: string; kind: Kind; ev: Ev; title: string; body: string }

const typeLabel: Record<string, string> = { penalty: ' (Elfmeter)', own_goal: ' (Eigentor)' }

export async function notifyNewEvents(db: SupabaseClient): Promise<{ sent: number; candidates: number; seeded: boolean }> {
  // Nur Spiele der letzten 4 Stunden betrachten
  const since = new Date(Date.now() - 4 * 3600e3).toISOString()
  const { data: events, error } = await db.from('event_view').select('id,status,start_time,round,competition,home,away,session,podium')
    .gte('start_time', since).lte('start_time', new Date().toISOString()).in('status', ['live', 'finished'])
  if (error) throw error
  // Spiele und Rennen, die in den nächsten 30 Minuten beginnen (Erinnerung)
  const now = Date.now()
  const { data: soon, error: soonError } = await db.from('event_view').select('id,status,start_time,round,competition,home,away,session,podium')
    .gt('start_time', new Date(now).toISOString()).lte('start_time', new Date(now + 30 * 60e3).toISOString())
    .eq('status', 'scheduled').eq('time_confirmed', true)
  if (soonError) throw soonError
  if (!events?.length && !soon?.length) return { sent: 0, candidates: 0, seeded: false }

  const { data: incidents } = events?.length
    ? await db.from('event_incident').select('id,event_id,minute,type,player,details').in('event_id', events.map((e) => e.id))
    : { data: [] }

  const notes: Note[] = []
  for (const ev of (soon ?? []) as Ev[]) {
    const mins = Math.max(1, Math.round((Date.parse(ev.start_time) - now) / 60e3))
    const what = ev.session
      ? `Start ${ev.competition.name} · ${ev.round?.split(' · ')[0] ?? ''}${ev.session === 'sprint' ? ' (Sprint)' : ''}`
      : `Anpfiff ${ev.home?.name ?? '?'} – ${ev.away?.name ?? '?'}`
    notes.push({ key: `${ev.id}|soon`, kind: 'soon', ev, title: `In ${mins} Min: ${what}`, body: [ev.competition.name, ev.round].filter(Boolean).join(' · ') })
  }
  for (const ev of (events ?? []) as Ev[]) {
    if (ev.session) {
      // Rennen: Start und Sieger (sobald das Ergebnis da ist)
      const name = `${ev.competition.name} · ${ev.round?.split(' · ')[0] ?? ''}${ev.session === 'sprint' ? ' (Sprint)' : ''}`
      notes.push({ key: `${ev.id}|kickoff`, kind: 'kickoff', ev, title: `Start: ${name}`, body: 'Das Rennen läuft.' })
      if (ev.status === 'finished' && ev.podium?.length) {
        const [p1, ...rest] = ev.podium
        notes.push({
          key: `${ev.id}|final`, kind: 'final', ev, title: `Sieger: ${p1.name}`,
          body: [name, ...rest.map((p) => `${p.position}. ${p.name}`)].join(' · '),
        })
      }
      continue
    }
    const h = ev.home?.name ?? '?', a = ev.away?.name ?? '?'
    const comp = [ev.competition.name, ev.round].filter(Boolean).join(' · ')
    notes.push({ key: `${ev.id}|kickoff`, kind: 'kickoff', ev, title: `Anpfiff: ${h} – ${a}`, body: comp })
    for (const i of (incidents ?? []) as Inc[]) {
      if (i.event_id !== ev.id) continue
      const score = i.details?.score ?? ''
      notes.push({
        key: `${ev.id}|goal|${i.id}`, kind: 'goal', ev,
        title: `Tor! ${h} ${score} ${a}`,
        body: `${i.minute != null ? i.minute + "' " : ''}${i.player ?? ''}${typeLabel[i.type] ?? ''}`.trim(),
      })
    }
    if (ev.status === 'finished') {
      notes.push({ key: `${ev.id}|final`, kind: 'final', ev, title: `Abpfiff: ${h} ${ev.home?.score ?? 0}:${ev.away?.score ?? 0} ${a}`, body: comp })
    }
  }

  // Beim allerersten Lauf nur merken, nichts senden (sonst Flut alter Meldungen)
  const { count } = await db.from('notification_log').select('key', { count: 'exact', head: true })
  const seeded = (count ?? 0) === 0

  // Neue Schlüssel eintragen; zurück kommen nur die, die noch nicht im Log waren
  const { data: inserted, error: logError } = await db.from('notification_log')
    .upsert(notes.map((n) => ({ key: n.key, event_id: n.ev.id })), { onConflict: 'key', ignoreDuplicates: true })
    .select('key')
  if (logError) throw logError
  const fresh = new Set((inserted ?? []).map((r) => r.key as string))
  const toSend = seeded ? [] : notes.filter((n) => fresh.has(n.key))
  if (toSend.length === 0) return { sent: 0, candidates: notes.length, seeded }

  // Beteiligte je Ereignis (Fußball: Heim/Gast, Rennen: alle Fahrer mit Ergebnis)
  const { data: parts } = await db.from('event_participant').select('event_id,team_id')
    .in('event_id', [...new Set(toSend.map((n) => n.ev.id))])
  const partIds = new Map<string, string[]>()
  for (const p of parts ?? []) partIds.set(p.event_id, [...(partIds.get(p.event_id) ?? []), p.team_id])
  const teamIds = [...new Set((parts ?? []).map((p) => p.team_id as string))]
  const eventIds = [...new Set(toSend.map((n) => n.ev.id))]
  const [byTeam, byEvent] = await Promise.all([
    db.from('push_subscription').select('*').overlaps('team_ids', teamIds),
    db.from('push_subscription').select('*').overlaps('event_ids', eventIds),
  ])
  if (byTeam.error) throw byTeam.error
  if (byEvent.error) throw byEvent.error
  const subs = [...new Map([...(byTeam.data ?? []), ...(byEvent.data ?? [])].map((s) => [s.endpoint, s])).values()]
  if (!subs.length) return { sent: 0, candidates: notes.length, seeded }

  const keys = await getVapidKeys(db)
  let sent = 0
  const gone = new Set<string>()
  for (const n of toSend) {
    const ids = partIds.get(n.ev.id) ?? []
    for (const s of subs as Sub[]) {
      const follows = s.team_ids.some((t) => ids.includes(t)) || (s.event_ids ?? []).includes(n.ev.id)
      if (gone.has(s.endpoint) || !follows) continue
      if ((n.kind === 'soon' && s.notify_soon === false) || (n.kind === 'kickoff' && !s.notify_kickoff) || (n.kind === 'goal' && !s.notify_goals) || (n.kind === 'final' && !s.notify_final)) continue
      try {
        const r = await sendPush(s, { title: n.title, body: n.body, url: `/spiel/${encodeURIComponent(n.ev.id)}`, tag: `${n.ev.id}|${n.kind}` }, keys, VAPID_SUBJECT)
        if (r.gone) gone.add(s.endpoint)
        else if (r.status < 300) sent++
        else console.error('push', r.status, s.endpoint.slice(0, 40))
      } catch (e) {
        console.error('push error', e)
      }
    }
  }
  if (gone.size) await db.from('push_subscription').delete().in('endpoint', [...gone])
  return { sent, candidates: notes.length, seeded }
}
