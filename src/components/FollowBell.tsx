import { useState } from 'react'
import { useFavorites } from '../data/favorites'
import { setFollowed, useFollowedEvents } from '../data/followed'
import { enablePush, isPushActive, pushSupported } from '../lib/push'
import type { EventWithTeams } from '../domain/types'

// Glocke auf der Spielseite: Mitteilungen nur für dieses eine Spiel
export function FollowBell({ e, onMessage }: { e: EventWithTeams; onMessage: (text: string) => void }) {
  const { isFollowed } = useFollowedEvents()
  const { ids: favIds } = useFavorites()
  const [busy, setBusy] = useState(false)
  const on = isFollowed(e.id)
  const viaFavorite = [e.home?.id, e.away?.id].some((id) => id && favIds.includes(id))

  async function toggle() {
    if (busy) return
    if (on) {
      setFollowed(e, false) // Server erfährt es automatisch (App.tsx)
      onMessage('Mitteilungen für dieses Spiel aus')
      return
    }
    if (!pushSupported()) {
      onMessage('Mitteilungen gehen auf dem iPhone nur in der App vom Home-Bildschirm.')
      return
    }
    setBusy(true)
    setFollowed(e, true)
    try {
      // Push noch aus? Dann jetzt einschalten (direkt aus dem Tipp, wie iOS es verlangt)
      if (!(await isPushActive())) await enablePush(favIds)
      onMessage('Du bekommst Anpfiff, Tore und Endstand dieses Spiels')
    } catch (err) {
      setFollowed(e, false)
      onMessage(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Mitteilungen für dieses Spiel aus' : 'Mitteilungen für dieses Spiel an'}
      title={viaFavorite && !on ? 'Kommt schon über deinen Favoriten' : undefined}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors active:opacity-60 ${busy ? 'opacity-50' : ''}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"
        fill={on ? 'var(--color-accent)' : 'none'} stroke={on ? 'var(--color-accent)' : 'var(--color-muted)'}>
        <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4a2 2 0 0 0 4 0" />
      </svg>
    </button>
  )
}
