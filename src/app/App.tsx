import { useEffect, useLayoutEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { TabBar } from './TabBar'
import { TodayPage } from '../pages/TodayPage'
import { CompetitionsPage } from '../pages/CompetitionsPage'
import { FavoritesPage } from '../pages/FavoritesPage'
import { SettingsPage } from '../pages/SettingsPage'
import { CompetitionPage } from '../pages/CompetitionPage'
import { TeamPage } from '../pages/TeamPage'
import { EventPage } from '../pages/EventPage'
import { TipsPage } from '../pages/TipsPage'
import { useFavorites } from '../data/favorites'
import { useFollowedEvents } from '../data/followed'
import { syncFavorites } from '../lib/push'
import { TABS, currentPageSwipe, goBack, isTabRoot, tabOf, type NavState, type TabRoot } from './nav'
import { useGestures } from './useGestures'
import { SportWheel } from './SportWheel'
import { useSport } from './sport'

const standalone =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

// Scroll-Position je Seite, damit man beim Zurückkommen dort weiterliest
const scrollPos = new Map<string, number>()

export function App() {
  const location = useLocation()
  const { pathname, search } = location
  const navType = useNavigationType()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const main = useRef<HTMLElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const pull = useRef<HTMLDivElement>(null)

  // Aktiver Tab: Detailseiten gehören zum zuletzt genutzten Tab
  const activeTab = useRef<TabRoot>('/')
  const lastPath = useRef<Partial<Record<TabRoot, string>>>({})
  activeTab.current = tabOf(pathname) ?? activeTab.current
  const here = pathname + search
  useEffect(() => {
    lastPath.current[activeTab.current] = here
  }, [here])

  // Animationsrichtung: Tab-Wechsel bringt sie im State mit, sonst vor (neu) / zurück
  const state = location.state as NavState | null
  const { sport, dir: sportDir } = useSport()
  const prevSport = useRef<string>(sport.id)
  const turned = prevSport.current !== sport.id
  const dir = turned ? sportDir : state?.dir ?? (navType === 'POP' ? 'back' : navType === 'PUSH' ? 'forward' : null)

  // Neue Sportart: App baut sich neu auf, jeder Tab startet wieder an seinem Anfang
  useEffect(() => {
    if (!turned) return
    prevSport.current = sport.id
    lastPath.current = {}
    scrollPos.clear()
    main.current?.scrollTo({ top: 0 })
    if (pathname !== activeTab.current || search) navigate(activeTab.current, { replace: true, state: { dir: sportDir ?? 'forward' } satisfies NavState })
  })
  const anim = dir === 'back' ? 'anim-back' : dir === 'forward' ? 'anim-forward' : ''

  // Scroll: neue Seite oben, beim Zurück/Tab-Wechsel die alte Position
  useLayoutEffect(() => {
    const el = main.current
    if (!el) return
    const saved = navType === 'PUSH' ? 0 : scrollPos.get(pathname) ?? 0
    el.scrollTop = saved
    // Inhalt kommt evtl. erst einen Moment später (Daten aus dem Cache)
    const raf = requestAnimationFrame(() => { if (saved && el.scrollTop !== saved) el.scrollTop = saved })
    const save = () => scrollPos.set(pathname, el.scrollTop)
    el.addEventListener('scroll', save, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('scroll', save)
    }
  }, [pathname, navType])

  function openTab(tab: TabRoot) {
    if (tab === activeTab.current) {
      // Erneut tippen: auf Detailseite zurück zum Tab-Anfang, sonst nach oben scrollen
      if (!isTabRoot(pathname)) navigate(tab, { replace: true, state: { dir: 'back' } satisfies NavState })
      else main.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const from = TABS.indexOf(activeTab.current), to = TABS.indexOf(tab)
    navigate(lastPath.current[tab] ?? tab, { replace: true, state: { dir: to > from ? 'forward' : 'back' } satisfies NavState })
  }

  useGestures(main, page, pull, {
    resolve: (d, startX) => {
      const own = currentPageSwipe()?.[d]
      if (own) return own
      if (isTabRoot(pathname)) {
        const i = TABS.indexOf(activeTab.current) + (d === 'left' ? 1 : -1)
        return i >= 0 && i < TABS.length ? () => openTab(TABS[i]) : undefined
      }
      // Detailseite: nach rechts wischen = zurück. Im Safari-Browser hat der Rand
      // schon die eigene Zurück-Geste, dort nicht doppelt auslösen.
      if (d === 'right' && (standalone || startX > 30)) return () => goBack(navigate, activeTab.current)
      return undefined
    },
    onRefresh: () => queryClient.refetchQueries({ type: 'active' }),
  })

  // Favoriten und verfolgte Spiele an das Push-Abo melden (nur wenn Push aktiv ist)
  const favKey = useFavorites().ids.join(',')
  const followKey = useFollowedEvents().ids.join(',')
  useEffect(() => {
    const t = setTimeout(() => {
      syncFavorites(favKey ? favKey.split(',') : []).catch(() => {})
    }, 1000)
    return () => clearTimeout(t)
  }, [favKey, followKey])

  return (
    <div className="flex h-full flex-col">
      <main ref={main} className="flex-1 overflow-x-hidden overflow-y-auto px-safe">
        <div ref={pull} className="pull-indicator" data-state="pull" aria-hidden="true">
          <div className="pt-safe flex h-full items-end justify-center pb-3 text-[var(--color-muted)]">
            <svg data-icon viewBox="0 0 24 24" className="pull-arrow h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14m-6-6 6 6 6-6" />
            </svg>
            <span className="pull-spinner h-5 w-5 rounded-full border-2 border-current border-t-transparent" />
          </div>
        </div>
        <div ref={page} key={sport.id + pathname} className={anim}>
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/wettbewerbe" element={<CompetitionsPage />} />
            <Route path="/wettbewerbe/:id" element={<CompetitionPage />} />
            <Route path="/team/:id" element={<TeamPage />} />
            <Route path="/spiel/:id" element={<EventPage />} />
            <Route path="/favoriten" element={<FavoritesPage />} />
            <Route path="/tipps" element={<TipsPage />} />
            <Route path="/einstellungen" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
      <SportWheel />
      <TabBar active={activeTab.current} onSelect={openTab} />
    </div>
  )
}
