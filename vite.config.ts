import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev') },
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
