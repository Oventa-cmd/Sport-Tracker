// Edge Function: Formel 1 und MotoGP (alle 10 Minuten per Cron, siehe supabase/cron.sql).
// Jeder Anbieter läuft für sich: Fällt einer aus, kommen die anderen trotzdem durch.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { fetchFormula1 } from '../_shared/providers/jolpica.ts'
import { fetchMotoGP } from '../_shared/providers/motogp.ts'
import type { SyncBatch } from '../_shared/model.ts'
import { notifyNewEvents } from '../_shared/notify.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

async function upsert(table: string, rows: object[], onConflict?: string) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + 500), onConflict ? { onConflict } : undefined)
    if (error) throw new Error(`${table}: ${error.message}`)
  }
}

async function save(b: SyncBatch) {
  await upsert('competition', b.competitions)
  await upsert('season', b.seasons)
  await upsert('team', b.teams)
  await upsert('event', b.events)
  await upsert('event_participant', b.participants, 'event_id,team_id')
  await upsert('standing', b.standings, 'season_id,team_id')
}

// Rennen, die schon mit Ergebnis in der Datenbank stehen
async function finishedWithResults(prefix: string): Promise<Set<string>> {
  const { data, error } = await db.from('event_participant').select('event_id')
    .like('event_id', `${prefix}%`).eq('position', 1)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.event_id as string))
}

Deno.serve(async () => {
  const started = Date.now()
  const out: Record<string, unknown> = {}
  const jobs: [string, () => Promise<SyncBatch>][] = [
    ['formula1', () => fetchFormula1()],
    ['motogp', async () => fetchMotoGP(await finishedWithResults('motogp:'))],
  ]
  for (const [name, job] of jobs) {
    try {
      const b = await job()
      await save(b)
      out[name] = { events: b.events.length, results: b.participants.length, standings: b.standings.length }
    } catch (e) {
      console.error(name, e)
      out[name] = { error: String(e) }
    }
  }
  out.push = await notifyNewEvents(db).catch((e) => ({ error: String(e) }))
  return Response.json({ ok: true, ...out, ms: Date.now() - started })
})
