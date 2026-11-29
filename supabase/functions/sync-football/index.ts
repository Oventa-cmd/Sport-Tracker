// Edge Function: holt Fußballdaten und schreibt sie in die Datenbank.
// Wird per Cron alle 2 Minuten aufgerufen (siehe supabase/cron.sql).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { fetchOpenLigaDB } from '../_shared/providers/openligadb.ts'
import type { SyncBatch } from '../_shared/model.ts'
import { notifyNewEvents } from '../_shared/notify.ts'

// SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY stellt Supabase automatisch bereit.
// Der Service-Role-Key bleibt auf dem Server und darf nie ins Frontend.
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

async function upsert(table: string, rows: object[], onConflict?: string) {
  // In Paketen schreiben, damit einzelne Anfragen klein bleiben
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + 500), onConflict ? { onConflict } : undefined)
    if (error) throw new Error(`${table}: ${error.message}`)
  }
}

async function save(b: SyncBatch) {
  // Reihenfolge wegen Fremdschlüsseln: erst Stammdaten, dann Spiele
  await upsert('competition', b.competitions)
  await upsert('season', b.seasons)
  await upsert('team', b.teams)
  await upsert('event', b.events)
  await upsert('event_participant', b.participants, 'event_id,team_id')
  await upsert('event_incident', b.incidents)
  await upsert('standing', b.standings, 'season_id,team_id')
}

Deno.serve(async () => {
  const started = Date.now()
  try {
    const batch = await fetchOpenLigaDB()
    await save(batch)
    // Push-Fehler sollen den Datenabruf nicht scheitern lassen
    const push = await notifyNewEvents(db).catch((e) => ({ error: String(e) }))
    return Response.json({
      ok: true, push, events: batch.events.length, teams: batch.teams.length,
      standings: batch.standings.length, ms: Date.now() - started,
    })
  } catch (e) {
    console.error(e)
    return Response.json({ ok: false, error: String(e) }, { status: 500 })
  }
})
