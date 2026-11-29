// Web-Push im Browser: Abo anlegen, an den Server melden, Favoriten aktuell halten.
// Auf dem iPhone nur in der installierten App (Home-Bildschirm) ab iOS 16.4.
import { supabase } from '../data/supabase'
import { followedEventIds } from '../data/followed'

export interface PushPrefs { soon: boolean; kickoff: boolean; goals: boolean; final: boolean }

const PREFS_KEY = 'push.prefs.v1'
const defaultPrefs: PushPrefs = { soon: true, kickoff: true, goals: true, final: true }

export function loadPrefs(): PushPrefs {
  try {
    return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }
  } catch {
    return defaultPrefs
  }
}
const savePrefs = (p: PushPrefs) => localStorage.setItem(PREFS_KEY, JSON.stringify(p))

export const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function call<T>(body: object): Promise<T> {
  if (!supabase) throw new Error('Keine Server-Verbindung konfiguriert')
  const { data, error } = await supabase.functions.invoke('push', { body })
  if (error) throw new Error(error.message)
  return data as T
}

function b64ToBytes(s: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const bin = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0)) as Uint8Array<ArrayBuffer>
}

// Service Worker abwarten, aber nicht ewig (z. B. wenn er gerade aktualisiert wird)
async function swReady(ms = 8000): Promise<ServiceWorkerRegistration> {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Service Worker nicht bereit, bitte App neu öffnen')), ms)),
  ])
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null
  const reg = await swReady()
  return reg.pushManager.getSubscription()
}

async function register(sub: PushSubscription, teamIds: string[], prefs: PushPrefs) {
  await call({ action: 'subscribe', subscription: sub.toJSON(), teamIds, eventIds: followedEventIds(), prefs })
}

export async function isPushActive(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== 'granted') return false
  return !!(await currentSubscription().catch(() => null))
}

// Muss direkt aus einem Tipp heraus aufgerufen werden (iOS verlangt das)
export async function enablePush(teamIds: string[]): Promise<void> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Mitteilungen wurden nicht erlaubt')
  const reg = await swReady()
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    const { publicKey } = await call<{ publicKey: string }>({ action: 'key' })
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) })
  }
  await register(sub, teamIds, loadPrefs())
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription()
  if (!sub) return
  await call({ action: 'unsubscribe', endpoint: sub.endpoint }).catch(() => {})
  await sub.unsubscribe()
}

export async function updatePrefs(prefs: PushPrefs, teamIds: string[]): Promise<void> {
  savePrefs(prefs)
  const sub = await currentSubscription()
  if (sub) await register(sub, teamIds, prefs)
}

export async function sendTestPush(): Promise<void> {
  const sub = await currentSubscription()
  if (!sub) throw new Error('Push ist nicht aktiv')
  const r = await call<{ ok: boolean; status?: number; error?: string }>({ action: 'test', endpoint: sub.endpoint })
  if (!r.ok) throw new Error(r.error ?? `Push-Dienst antwortet mit ${r.status}`)
}

// Favoriten oder verfolgte Spiele geändert -> Server informieren (nur wenn Push aktiv ist)
export async function syncFavorites(teamIds: string[]): Promise<void> {
  const sub = await currentSubscription()
  if (sub && Notification.permission === 'granted') await register(sub, teamIds, loadPrefs())
}
