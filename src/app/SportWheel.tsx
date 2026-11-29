import { useRef, useState } from 'react'
import { SPORTS, turnSport, useSport } from './sport'

const STEP = 96 // Abstand der Stationen in px

// Drehteller: Wischen dreht zur nächsten Sportart, endlos im Kreis
export function SportWheel() {
  const { index } = useSport()
  const [drag, setDrag] = useState(0)
  const [animating, setAnimating] = useState(false)
  const start = useRef<{ x: number; y: number; t: number; locked: boolean | null } | null>(null)
  const n = SPORTS.length

  // Erst zur Zielstation gleiten, dann umschalten (ohne Sprung)
  function rotate(steps: number) {
    setAnimating(true)
    setDrag(-steps * STEP)
    setTimeout(() => {
      setAnimating(false)
      setDrag(0)
      if (steps) {
        navigator.vibrate?.(8)
        turnSport(steps)
      }
    }, 220)
  }

  function finish(dx: number, dt: number) {
    const fast = Math.abs(dx) > 25 && dt < 250
    const steps = Math.abs(dx) > STEP * 0.4 || fast ? -Math.sign(dx) * (Math.abs(dx) > STEP * 1.6 ? 2 : 1) : 0
    rotate(steps)
  }

  // Sichtbare Stationen: 2 links, Mitte, 2 rechts (Kreis, also mit Wiederholung)
  const items = [-2, -1, 0, 1, 2].map((o) => ({ o, s: SPORTS[(((index + o) % n) + n) % n] }))

  return (
    <div
      className="px-safe relative h-12 touch-none overflow-hidden border-t border-black/10 bg-[var(--color-bg)]/90 select-none dark:border-white/10"
      onTouchStart={(e) => {
        const t = e.touches[0]
        start.current = { x: t.clientX, y: t.clientY, t: Date.now(), locked: null }
        setAnimating(false)
      }}
      onTouchMove={(e) => {
        const s = start.current
        if (!s) return
        const t = e.touches[0]
        setDrag(Math.max(-2 * STEP, Math.min(2 * STEP, t.clientX - s.x)))
      }}
      onTouchEnd={(e) => {
        const s = start.current
        start.current = null
        if (!s) return
        const t = e.changedTouches[0]
        finish(t.clientX - s.x, Date.now() - s.t)
      }}
      aria-label="Sportart wählen"
      role="tablist"
    >
      {/* Mitte markieren */}
      <div className="pointer-events-none absolute inset-y-1.5 left-1/2 w-28 -translate-x-1/2 rounded-full bg-[var(--color-accent)]/15" />
      {items.map(({ o, s }) => {
        const pos = o * STEP + drag
        const d = Math.min(Math.abs(pos) / STEP, 2)
        const active = o === 0
        return (
          <button
            key={`${o}:${s.id}`}
            role="tab"
            aria-selected={active}
            onClick={() => o !== 0 && !animating && rotate(o)}
            className="absolute top-0 left-1/2 flex h-12 w-28 items-center justify-center gap-1.5"
            style={{
              transform: `translateX(calc(-50% + ${pos}px)) scale(${1 - d * 0.18})`,
              opacity: 1 - d * 0.4,
              transition: animating ? 'transform 220ms cubic-bezier(.2,.8,.2,1), opacity 220ms' : 'none',
            }}
          >
            <span className="text-xl" aria-hidden="true">{s.icon}</span>
            <span className={`text-sm font-semibold whitespace-nowrap ${d < 0.5 ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)]'}`}>
              {s.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
