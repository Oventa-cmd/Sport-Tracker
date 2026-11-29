// Wischgesten und "Ziehen zum Aktualisieren" für den Scroll-Bereich der App.
import { useEffect, useRef, type RefObject } from 'react'

export interface GestureOptions {
  // Liefert die Aktion für eine Wischrichtung (oder nichts, dann folgt die Seite dem Finger nicht)
  resolve: (dir: 'left' | 'right', startX: number) => (() => void) | undefined
  onRefresh: () => Promise<unknown>
}

const PULL_MAX = 90
const PULL_TRIGGER = 64

// Liegt der Finger in einem Element, das selbst seitlich scrollt (Tabelle, Tag-Auswahl)?
function inHorizontalScroller(target: Element | null, root: Element) {
  for (let n = target; n && n !== root; n = n.parentElement) {
    const o = getComputedStyle(n).overflowX
    if ((o === 'auto' || o === 'scroll') && n.scrollWidth > n.clientWidth + 1) return true
  }
  return false
}

export function useGestures(
  main: RefObject<HTMLElement | null>,
  page: RefObject<HTMLElement | null>,
  pull: RefObject<HTMLElement | null>,
  opts: GestureOptions,
) {
  const latest = useRef(opts)
  latest.current = opts

  useEffect(() => {
    const el = main.current
    if (!el) return
    let sx = 0, sy = 0, st = 0
    let lock: 'x' | 'y' | null = null
    let active = false
    let atTop = false
    let action: (() => void) | undefined
    let pullDist = 0
    let refreshing = false

    const setPage = (dx: number, animate: boolean) => {
      const p = page.current
      if (!p) return
      p.style.transition = animate ? 'transform 200ms ease, opacity 200ms ease' : 'none'
      p.style.transform = dx ? `translateX(${dx}px)` : ''
      p.style.opacity = dx ? String(1 - Math.min(Math.abs(dx) / 600, 0.3)) : ''
    }
    const setPull = (d: number, animate: boolean) => {
      const p = pull.current
      if (!p) return
      p.style.transition = animate ? 'height 200ms ease' : 'none'
      p.style.height = `${d}px`
      p.dataset.state = refreshing ? 'loading' : d >= PULL_TRIGGER ? 'release' : 'pull'
      const icon = p.querySelector<HTMLElement>('[data-icon]')
      if (icon && !refreshing) icon.style.transform = `rotate(${Math.min(d / PULL_TRIGGER, 1) * 180}deg)`
    }

    function start(e: TouchEvent) {
      active = e.touches.length === 1 && !refreshing && !inHorizontalScroller(e.target as Element, el!)
      if (!active) return
      const t = e.touches[0]
      sx = t.clientX; sy = t.clientY; st = Date.now()
      lock = null; action = undefined; pullDist = 0
      atTop = el!.scrollTop <= 0
    }

    function move(e: TouchEvent) {
      if (!active) return
      const t = e.touches[0]
      const dx = t.clientX - sx, dy = t.clientY - sy
      if (!lock) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y'
        if (lock === 'x') action = latest.current.resolve(dx < 0 ? 'left' : 'right', sx)
      }
      if (lock === 'x') {
        if (!action) return
        // Richtung gewechselt? Dann gilt die neue Richtung
        const dir = dx < 0 ? 'left' : 'right'
        action = latest.current.resolve(dir, sx)
        if (!action) return setPage(0, false)
        e.preventDefault()
        setPage(dx * 0.35, false)
      } else if (atTop && dy > 0 && el!.scrollTop <= 0) {
        e.preventDefault()
        pullDist = Math.min(dy * 0.5, PULL_MAX)
        setPull(pullDist, false)
      }
    }

    function end(e: TouchEvent) {
      if (!active) return
      active = false
      const t = e.changedTouches[0]
      const dx = t ? t.clientX - sx : 0
      const dt = Date.now() - st
      if (lock === 'x' && action) {
        const fast = Math.abs(dx) > 35 && dt < 300
        setPage(0, true)
        if (Math.abs(dx) > 70 || fast) action()
      } else if (lock === 'y' && pullDist > 0) {
        if (pullDist >= PULL_TRIGGER) {
          refreshing = true
          setPull(48, true)
          latest.current.onRefresh().finally(() => {
            refreshing = false
            setPull(0, true)
          })
        } else {
          setPull(0, true)
        }
      }
    }

    function cancel() {
      if (!active) return
      active = false
      setPage(0, true)
      if (!refreshing) setPull(0, true)
    }

    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', cancel)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', cancel)
    }
  }, [main, page, pull])
}
