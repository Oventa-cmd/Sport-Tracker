// Navigation wie in einer iOS-App: 4 Haupt-Tabs, jeder Tab merkt sich seine letzte Seite.
import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams, type NavigateFunction } from 'react-router-dom'

export const TABS = ['/', '/wettbewerbe', '/favoriten', '/einstellungen'] as const
export type TabRoot = (typeof TABS)[number]

export const isTabRoot = (pathname: string) => (TABS as readonly string[]).includes(pathname)

// Zu welchem Tab gehört eine Seite? null = Detailseite, gehört zum zuletzt genutzten Tab
export function tabOf(pathname: string): TabRoot | null {
  if (isTabRoot(pathname)) return pathname as TabRoot
  if (pathname.startsWith('/wettbewerbe/')) return '/wettbewerbe'
  return null
}

// Richtung für die Wechsel-Animation (steht im History-State)
export type Dir = 'forward' | 'back'
export interface NavState { dir?: Dir }

// Zurück: in der Historie, sonst zur Startseite des Tabs
export function goBack(navigate: NavigateFunction, fallback: string = '/') {
  const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
  if (idx > 0) navigate(-1)
  else navigate(fallback, { replace: true, state: { dir: 'back' } satisfies NavState })
}

// ---- Wischgesten je Seite ----
// Eine Seite kann eigene Aktionen für Wischen nach links/rechts anmelden (z. B. Unter-Tabs).
// Ohne Anmeldung gilt: Haupt-Tab wechseln bzw. auf Detailseiten nach rechts = zurück.
export interface SwipeHandlers { left?: () => void; right?: () => void }
let pageSwipe: SwipeHandlers | null = null
export const currentPageSwipe = () => pageSwipe

export function usePageSwipe(h: SwipeHandlers | null) {
  useEffect(() => {
    if (!h) return
    pageSwipe = h
    return () => {
      if (pageSwipe === h) pageSwipe = null
    }
  })
}

// Unter-Tabs (Segmente) über die URL (?tab=...): bleiben beim Zurückkommen erhalten
// und lassen sich per Wischen wechseln.
export function useTabParam<T extends string>(values: readonly T[], fallback: T, opts: { swipe?: boolean; param?: string } = {}) {
  const param = opts.param ?? 'tab'
  const [params, setParams] = useSearchParams()
  const raw = params.get(param) as T | null
  const tab: T = raw && values.includes(raw) ? raw : fallback
  const idx = values.indexOf(tab)

  // Animation je nach Richtung des Wechsels
  const prev = useRef(tab)
  const anim = useRef('')
  if (prev.current !== tab) {
    anim.current = values.indexOf(tab) > values.indexOf(prev.current) ? 'anim-forward' : 'anim-back'
    prev.current = tab
  }

  const setTab = (v: T) => {
    if (v === tab) return
    const next = new URLSearchParams(params)
    next.set(param, v)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  usePageSwipe(opts.swipe === false ? null : {
    left: idx < values.length - 1 ? () => setTab(values[idx + 1]) : undefined,
    right: idx > 0 ? () => setTab(values[idx - 1]) : undefined,
  })

  return { tab, setTab, anim: anim.current }
}

export function useBack() {
  const navigate = useNavigate()
  return () => goBack(navigate)
}
