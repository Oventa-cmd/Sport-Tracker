// Holt die VAPID-Schlüssel aus dem Vault. Beim allerersten Aufruf werden sie erzeugt.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { generateVapidKeys, type VapidKeys } from './webpush.ts'

// "sub" im VAPID-JWT: Kontakt-URL des Absenders (Apple verlangt https: oder mailto:)
export const VAPID_SUBJECT = 'https://sport-tracker.arne-weller05.workers.dev'

let cached: VapidKeys | null = null

export async function getVapidKeys(db: SupabaseClient): Promise<VapidKeys> {
  if (cached) return cached
  const read = async () => {
    const { data, error } = await db.rpc('get_vapid_keys')
    if (error) throw new Error('get_vapid_keys: ' + error.message)
    return data as { public: string | null; private_jwk: string | null }
  }
  let k = await read()
  if (!k.public || !k.private_jwk) {
    const fresh = await generateVapidKeys()
    const { error } = await db.rpc('set_vapid_keys', {
      public_key: fresh.publicKey,
      private_jwk: JSON.stringify(fresh.privateJwk),
    })
    if (error) throw new Error('set_vapid_keys: ' + error.message)
    k = await read() // falls parallel schon jemand Schlüssel gesetzt hat, gilt der gespeicherte
  }
  cached = { publicKey: k.public!, privateJwk: JSON.parse(k.private_jwk!) }
  return cached
}
