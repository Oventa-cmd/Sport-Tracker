import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

// Commit für die Versionsanzeige: Cloudflare setzt WORKERS_CI_COMMIT_SHA, lokal fragen wir git
function commitHash(): string {
  const ci = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.CF_PAGES_COMMIT_SHA
  if (ci) return ci.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'lokal'
  }
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __COMMIT__: JSON.stringify(commitHash()),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Icons und iOS-Splash-Screens kommen aus pwa-assets.config.ts
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'Sport Tracker',
        short_name: 'Sport',
        description: 'Spiele, Ergebnisse und Tabellen deiner Vereine',
        lang: 'de',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        background_color: '#0b0f14',
        theme_color: '#0b0f14',
      },
      workbox: {
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // Daten von Supabase: erst Netz, bei Offline der letzte Stand aus dem Cache
            urlPattern: ({ url }) => url.hostname.endsWith('.supabase.co'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-data',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 200, maxAgeSeconds: 7 * 24 * 3600 },
            },
          },
          {
            // Logos und Flaggen
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: { maxEntries: 500, maxAgeSeconds: 30 * 24 * 3600 },
            },
          },
        ],
      },
    }),
  ],
})
