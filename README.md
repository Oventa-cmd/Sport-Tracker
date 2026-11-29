# Sport Tracker

Mobile-first PWA für Spielpläne, Live-Ergebnisse und Tabellen. Start mit Fußball (1. bis 3. Liga, DFB-Pokal), später weitere Sportarten.

**Stack:** React + Vite + TypeScript + Tailwind, vite-plugin-pwa, TanStack Query, Supabase, Cloudflare Pages.

## Ordner

| Ordner | Inhalt |
| --- | --- |
| `src/app` | App-Rahmen, Router, Tab-Leiste |
| `src/pages` | Heute, Wettbewerbe, Favoriten, Einstellungen |
| `src/components` | Spielkarte, Teamlogo, Seitenkopf |
| `src/domain` | Generisches Datenmodell (TypeScript-Typen) |
| `src/data` | Supabase-Client, Daten-Hooks, Beispieldaten |
| `supabase/migrations` | Datenbanktabellen |
| `supabase/functions` | Edge Function `sync-football` + Anbieter-Adapter |

## Lokal starten

```bash
npm install
npm run dev
```

Ohne `.env` zeigt die App Beispieldaten. Auf dem iPhone im selben WLAN: die angezeigte `Network`-Adresse in Safari öffnen.

## Supabase einrichten (einmalig)

1. Auf [supabase.com](https://supabase.com) ein kostenloses Projekt anlegen (Region Frankfurt).
2. **SQL Editor:** Inhalt von `supabase/migrations/0001_init.sql` ausführen.
3. **Edge Function deployen** (Supabase CLI):
   ```bash
   npx supabase login
   npx supabase link --project-ref DEIN-PROJEKT
   npx supabase functions deploy sync-football
   ```
4. **Cron:** `supabase/cron.sql` anpassen (URL + anon-Key) und im SQL Editor ausführen. Danach lädt Supabase alle 2 Minuten neue Daten.
5. `.env.example` nach `.env.local` kopieren, URL und anon-Key eintragen, `npm run dev` neu starten.

Der **anon-Key** darf ins Frontend (er erlaubt nur Lesen). Der **service_role-Key** nie.

## Deployment auf Cloudflare Pages

1. Cloudflare Dashboard > Workers & Pages > Create > Pages > mit GitHub verbinden > dieses Repo.
2. Build command `npm run build`, Output `dist`.
3. Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## Auf dem iPhone installieren

Safari > Seite öffnen > Teilen > **Zum Home-Bildschirm**. Die App startet dann ohne Browserleiste.

## Icons und Splash-Screens

Quelle ist `public/logo.svg`. Nach einer Änderung `npm run icons` ausführen.

## Datenquellen und Lizenz

- [OpenLigaDB](https://www.openligadb.de): Daten unter ODbL, Quellenangabe in der App (Einstellungen).
- Vereinslogos stammen aus den API-Daten und gehören den Vereinen.
