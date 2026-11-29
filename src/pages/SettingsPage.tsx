import { PageHeader } from '../components/PageHeader'

export function SettingsPage() {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true

  return (
    <>
      <PageHeader title="Einstellungen" />
      <div className="mx-4 mt-2 space-y-4">
        <section className="rounded-xl bg-[var(--color-surface)] p-4 text-sm">
          <p>Installiert als App: <strong>{standalone ? 'Ja' : 'Nein'}</strong></p>
          {!standalone && (
            <p className="mt-2 text-[var(--color-muted)]">
              In Safari auf „Teilen“ tippen und „Zum Home-Bildschirm“ wählen.
            </p>
          )}
        </section>
        <section className="rounded-xl bg-[var(--color-surface)] p-4 text-xs text-[var(--color-muted)]">
          <p>Datenquellen: OpenLigaDB (Lizenz ODbL, openligadb.de), football-data.org.</p>
          <p className="mt-1">Version {__APP_VERSION__}</p>
        </section>
      </div>
    </>
  )
}
