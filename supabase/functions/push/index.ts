// Edge Function für Push-Abos der App.
//   {action:'key'}                                   -> öffentlicher VAPID-Schlüssel
//   {action:'subscribe', subscription, teamIds, eventIds, prefs} -> Abo speichern/aktualisieren
//   {action:'unsubscribe', endpoint}                 -> Abo löschen
//   {action:'test', endpoint}                        -> Test-Meldung an dieses Gerät
// Aufruf mit dem öffentlichen anon-Key (verify_jwt = true).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { getVapidKeys, VAPID_SUBJECT } from '../_shared/vapid.ts'
import { sendPush } from '../_shared/webpush.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })

// Nur echte Push-Dienste zulassen (Apple, Google, Mozilla, Microsoft)
const allowedHosts = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]
const validEndpoint = (e: unknown): e is string => {
  try {
    const u = new URL(String(e))
    return u.protocol === 'https:' && allowedHosts.some((r) => r.test(u.hostname))
  } catch {
    return false
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'JSON erwartet' }, 400)
  }

  try {
    switch (body.action) {
      case 'key': {
        const keys = await getVapidKeys(db)
        return json({ publicKey: keys.publicKey })
      }
      case 'subscribe': {
        const sub = body.subscription as { endpoint?: string; keys?: { p256dh?: string; auth?: string } }
        if (!validEndpoint(sub?.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return json({ error: 'Ungültiges Abo' }, 400)
        const teamIds = (Array.isArray(body.teamIds) ? body.teamIds : []).map(String).slice(0, 50)
        const eventIds = (Array.isArray(body.eventIds) ? body.eventIds : []).map(String).slice(0, 100)
        const prefs = (body.prefs ?? {}) as Record<string, unknown>
        const { error } = await db.from('push_subscription').upsert({
          endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, team_ids: teamIds, event_ids: eventIds,
          notify_kickoff: prefs.kickoff !== false, notify_goals: prefs.goals !== false, notify_final: prefs.final !== false, notify_soon: prefs.soon !== false,
          updated_at: new Date().toISOString(),
        })
        if (error) throw error
        return json({ ok: true })
      }
      case 'unsubscribe': {
        if (!validEndpoint(body.endpoint)) return json({ error: 'Ungültiger Endpoint' }, 400)
        const { error } = await db.from('push_subscription').delete().eq('endpoint', body.endpoint)
        if (error) throw error
        return json({ ok: true })
      }
      case 'test': {
        if (!validEndpoint(body.endpoint)) return json({ error: 'Ungültiger Endpoint' }, 400)
        const { data } = await db.from('push_subscription').select('*').eq('endpoint', body.endpoint).maybeSingle()
        if (!data) return json({ error: 'Abo nicht gefunden' }, 404)
        const keys = await getVapidKeys(db)
        const r = await sendPush(data, { title: 'Sport Tracker', body: 'Push funktioniert ✅', url: '/einstellungen' }, keys, VAPID_SUBJECT)
        if (r.gone) await db.from('push_subscription').delete().eq('endpoint', data.endpoint)
        return json({ ok: r.status < 300, status: r.status })
      }
      default:
        return json({ error: 'Unbekannte Aktion' }, 400)
    }
  } catch (e) {
    console.error(e)
    return json({ error: String(e) }, 500)
  }
})
