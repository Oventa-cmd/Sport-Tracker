// Web Push ohne Zusatz-Bibliothek, nur mit WebCrypto:
// - VAPID (RFC 8292): signiertes JWT, damit der Push-Dienst (z. B. Apple) weiß, wer sendet
// - Verschlüsselung "aes128gcm" (RFC 8291): nur das Gerät kann die Nachricht lesen

export interface PushSubscriptionKeys {
  endpoint: string
  p256dh: string
  auth: string
}

export interface VapidKeys {
  publicKey: string // base64url, 65 Byte (unkomprimierter EC-Punkt)
  privateJwk: JsonWebKey
}

const enc = new TextEncoder()
// Byte-Array mit normalem ArrayBuffer (so erwartet es WebCrypto/fetch in den TS-Typen)
type Bytes = Uint8Array<ArrayBuffer>
const utf8 = (s: string): Bytes => enc.encode(s) as Bytes

export function b64urlEncode(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function b64urlDecode(s: string): Bytes {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4))
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0)) as Bytes
}

function concat(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

// Neues VAPID-Schlüsselpaar (einmalig)
export async function generateVapidKeys(): Promise<VapidKeys> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  return { publicKey: b64urlEncode(pub), privateJwk }
}

async function vapidAuthorization(endpoint: string, subject: string, keys: VapidKeys): Promise<string> {
  const header = b64urlEncode(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = b64urlEncode(utf8(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject,
  })))
  const key = await crypto.subtle.importKey('jwk', keys.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  // WebCrypto liefert die Signatur bereits im JWS-Format (r||s, 64 Byte)
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(`${header}.${claims}`)))
  return `vapid t=${header}.${claims}.${b64urlEncode(sig)}, k=${keys.publicKey}`
}

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, bytes: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8))
}

// Verschlüsselt die Nachricht für genau dieses Gerät (RFC 8291)
export async function encryptPayload(payload: Uint8Array, p256dh: string, authSecret: string): Promise<Bytes> {
  const uaPublic = b64urlDecode(p256dh)
  const auth = b64urlDecode(authSecret)

  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey))
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256))

  const keyInfo = concat(utf8('WebPush: info\0'), uaPublic, asPublic)
  const ikm = await hkdf(auth, shared, keyInfo, 32)
  const salt = crypto.getRandomValues(new Uint8Array(16)) as Bytes
  const cek = await hkdf(salt, ikm, utf8('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, utf8('Content-Encoding: nonce\0'), 12)

  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  // 0x02 = letzter (und einziger) Datensatz
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(payload, new Uint8Array([2]))))

  const rs = new Uint8Array([0, 0, 16, 0]) // Datensatzgröße 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher)
}

export interface SendResult {
  status: number
  gone: boolean // Abo existiert nicht mehr -> löschen
}

export async function sendPush(sub: PushSubscriptionKeys, message: object, keys: VapidKeys, subject: string): Promise<SendResult> {
  const body = await encryptPayload(utf8(JSON.stringify(message)), sub.p256dh, sub.auth)
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidAuthorization(sub.endpoint, subject, keys),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '3600',
      Urgency: 'high',
    },
    body,
  })
  await res.body?.cancel()
  return { status: res.status, gone: res.status === 404 || res.status === 410 }
}
