import { Navigate, Route, Routes } from 'react-router-dom'
import { TabBar } from './TabBar'
import { TodayPage } from '../pages/TodayPage'
import { CompetitionsPage } from '../pages/CompetitionsPage'
import { FavoritesPage } from '../pages/FavoritesPage'
import { SettingsPage } from '../pages/SettingsPage'

export function App() {
  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 overflow-y-auto px-safe">
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/wettbewerbe" element={<CompetitionsPage />} />
          <Route path="/favoriten" element={<FavoritesPage />} />
          <Route path="/einstellungen" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar />
    </div>
  )
}
