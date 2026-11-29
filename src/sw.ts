/// <reference lib="webworker" />
// Eigener Service Worker: Offline-Cache (wie bisher) + Empfang von Push-Meldungen.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst, NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope

// Neue Version sofort aktivieren (Auto-Update)
self.skipWaiting()
clientsClaim()

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

// Daten von Supabase: erst Netz, bei Offline der letzte Stand aus dem Cache.
// Edge Functions (Push, Kalender) nicht cachen.
registerRoute(
  ({ url, request }) => url.hostname.endsWith('.supabase.co') && request.method === 'GET' && !url.pathname.startsWith('/functions/'),
  new NetworkFirst({
    cacheName: 'api-data',
    networkTimeoutSeconds: 5,
    plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 7 * 24 * 3600 })],
  }),
)

// Logos und Flaggen
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'images',
    plugins: [new ExpirationPlugin({ maxEntries: 500, maxAgeSeconds: 30 * 24 * 3600 })],
  }),
)

interface PushMessage { title: string; body?: string; url?: string; tag?: string }

self.addEventListener('push', (event) => {
  let msg: PushMessage = { title: 'Sport Tracker' }
  try {
    msg = { ...msg, ...(event.data?.json() as PushMessage) }
  } catch {
    msg.body = event.data?.text()
  }
  event.waitUntil(
    self.registration.showNotification(msg.title, {
      body: msg.body,
      tag: msg.tag,
      icon: '/pwa-192x192.png',
      data: { url: msg.url ?? '/' },
    }),
  )
})

// Tipp auf die Meldung: App öffnen (oder vorhandenes Fenster nutzen) und zum Spiel springen
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data?.url as string) ?? '/', self.location.origin).href
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const win = wins[0]
      if (win) {
        await win.focus()
        return win.navigate(url)
      }
      return self.clients.openWindow(url)
    })(),
  )
})
