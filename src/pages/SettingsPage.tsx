import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { PushSettings } from '../components/PushSettings'

const buildTime = new Date(__BUILD_TIME__).toLocaleString('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

export function SettingsPage() {
  const [checking, setChecking] = useState(false)
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true

  // Fragt den Server nach einer neuen Version und lädt die App neu
  async function checkForUpdate() {
    setChecking(true)
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      await reg?.update()
    } finally {
      location.reload()
    }
  }

  return (
    <>
      <PageHeader title="Einstellungen" />
      <div className="mx-4 mt-2 space-y-4 pb-4">
        <section className="divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] text-sm dark:divide-white/5">
          <div className="flex min-h-[44px] items-center px-4">
            <span className="flex-1">Version</span>
            <span className="font-semibold tabular-nums">{__APP_VERSION__}</span>
          </div>
          <div className="flex min-h-[44px] items-center px-4">
            <span className="flex-1">Erstellt am</span>
            <span className="tabular-nums text-[var(--color-muted)]">{buildTime}</span>
          </div>
          <div className="flex min-h-[44px] items-center px-4">
            <span className="flex-1">Build</span>
            <span className="font-mono text-[var(--color-muted)]">{__COMMIT__}</span>
          </div>
          <button onClick={checkForUpdate} disabled={checking}
            className="flex min-h-[44px] w-full items-center px-4 text-left text-[var(--color-accent)]">
            {checking ? 'Suche …' : 'Nach Update suchen'}
          </button>
        </section>

        <section className="rounded-xl bg-[var(--color-surface)] p-4 text-sm">
          <p>Installiert als App: <strong>{standalone ? 'Ja' : 'Nein'}</strong></p>
          {!standalone && (
            <p className="mt-2 text-[var(--color-muted)]">
              In Safari auf „Teilen“ tippen und „Zum Home-Bildschirm“ wählen.
            </p>
          )}
        </section>

        <PushSettings standalone={standalone} />

        <section className="rounded-xl bg-[var(--color-surface)] p-4 text-xs text-[var(--color-muted)]">
          <p>Datenquellen: OpenLigaDB (Lizenz ODbL, openligadb.de), Formel 1: Jolpica F1 API (auch Zeitplan und Qualifying), MotoGP: motogp.com. Streckenlayouts: bacinger/f1-circuits (MIT) und © OpenStreetMap-Mitwirkende (ODbL).</p>
          <p className="mt-1">Vereinslogos gehören den jeweiligen Vereinen.</p>
        </section>
      </div>
    </>
  )
}
