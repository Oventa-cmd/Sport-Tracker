import { useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { TabBar } from './TabBar'
import { TodayPage } from '../pages/TodayPage'
import { CompetitionsPage } from '../pages/CompetitionsPage'
import { FavoritesPage } from '../pages/FavoritesPage'
import { SettingsPage } from '../pages/SettingsPage'
import { CompetitionPage } from '../pages/CompetitionPage'
import { TeamPage } from '../pages/TeamPage'
import { EventPage } from '../pages/EventPage'
import { useFavorites } from '../data/favorites'
import { syncFavorites } from '../lib/push'

export function App() {
  // Beim Seitenwechsel nach oben scrollen
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    main.current?.scrollTo(0, 0)
  }, [pathname])

  // Favoriten an das Push-Abo melden (nur wenn Push aktiv ist)
  const favKey = useFavorites().ids.join(',')
  useEffect(() => {
    const t = setTimeout(() => {
      syncFavorites(favKey ? favKey.split(',') : []).catch(() => {})
    }, 1000)
    return () => clearTimeout(t)
  }, [favKey])

  return (
    <div className="flex h-full flex-col">
      <main ref={main} className="flex-1 overflow-y-auto px-safe">
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/wettbewerbe" element={<CompetitionsPage />} />
          <Route path="/wettbewerbe/:id" element={<CompetitionPage />} />
          <Route path="/team/:id" element={<TeamPage />} />
          <Route path="/spiel/:id" element={<EventPage />} />
          <Route path="/favoriten" element={<FavoritesPage />} />
          <Route path="/einstellungen" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar />
    </div>
  )
}
