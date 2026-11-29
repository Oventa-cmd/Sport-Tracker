import { useEffect, useState } from 'react'
import { useFavorites } from '../data/favorites'
import {
  currentSubscription, disablePush, enablePush, loadPrefs, pushSupported, sendTestPush, updatePrefs,
  type PushPrefs,
} from '../lib/push'

const labels: [keyof PushPrefs, string][] = [
  ['soon', '30 Min vorher'],
  ['kickoff', 'Anpfiff / Start'],
  ['goals', 'Tore'],
  ['final', 'Endstand'],
]

// Push-Bereich in den Einstellungen
export function PushSettings({ standalone }: { standalone: boolean }) {
  const { ids } = useFavorites()
  const [active, setActive] = useState<boolean | null>(null)
  const [prefs, setPrefs] = useState(loadPrefs)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    currentSubscription()
      .then((s) => setActive(!!s && Notification.permission === 'granted'))
      .catch(() => setActive(false))
  }, [])

  async function run(fn: () => Promise<void>, ok?: string) {
    setBusy(true)
    setNote(null)
    try {
      await fn()
      if (ok) setNote(ok)
    } catch (e) {
      setNote(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const row = 'flex min-h-[44px] w-full items-center px-4 text-left'

  if (!pushSupported()) {
    return (
      <section className="rounded-xl bg-[var(--color-surface)] p-4 text-sm">
        <p className="font-semibold">Mitteilungen</p>
        <p className="mt-1 text-[var(--color-muted)]">
          {standalone
            ? 'Dieses Gerät unterstützt keine Push-Mitteilungen (iPhone: ab iOS 16.4).'
            : 'Push geht auf dem iPhone nur in der App vom Home-Bildschirm. Bitte von dort öffnen.'}
        </p>
      </section>
    )
  }

  return (
    <section className="divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] text-sm dark:divide-white/5">
      <div className={row}>
        <span className="flex-1 font-semibold">Mitteilungen</span>
        <span className="text-[var(--color-muted)]">{active == null ? '…' : active ? 'An' : 'Aus'}</span>
      </div>
      {active ? (
        <>
          {labels.map(([k, label]) => (
            <label key={k} className={row}>
              <span className="flex-1">{label}</span>
              <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={prefs[k]} disabled={busy}
                onChange={(e) => {
                  const next = { ...prefs, [k]: e.target.checked }
                  setPrefs(next)
                  run(() => updatePrefs(next, ids))
                }} />
            </label>
          ))}
          <button className={`${row} text-[var(--color-accent)]`} disabled={busy}
            onClick={() => run(sendTestPush, 'Test-Meldung gesendet')}>
            Test-Meldung senden
          </button>
          <button className={`${row} text-red-500`} disabled={busy}
            onClick={() => run(async () => { await disablePush(); setActive(false) })}>
            Mitteilungen ausschalten
          </button>
        </>
      ) : (
        <button className={`${row} text-[var(--color-accent)]`} disabled={busy || active == null}
          onClick={() => run(async () => { await enablePush(ids); setActive(true) }, 'Mitteilungen sind an')}>
          {busy ? 'Einen Moment …' : 'Mitteilungen einschalten'}
        </button>
      )}
      <p className="px-4 py-3 text-xs text-[var(--color-muted)]">
        {note ?? (ids.length
          ? `Für deine ${ids.length} Favoriten und Spiele mit Glocke: Anpfiff, Tore und Endstand (ca. 2 Min verzögert).`
          : 'Markiere Vereine als Favorit (Stern) oder tippe bei einem Spiel auf die Glocke.')}
      </p>
    </section>
  )
}
