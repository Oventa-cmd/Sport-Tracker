import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { TeamList } from '../components/TeamList'
import { useFavorites } from '../data/favorites'
import { useTeamSearch } from '../data/queries'
import { calendarAvailable, subscribeUrl } from '../lib/calendar'
import { CalendarButton } from '../components/CalendarButton'
import { sportOfId, useSport } from '../app/sport'
import { Link } from 'react-router-dom'
import { useTips } from '../data/tips'

export function FavoritesPage() {
  // Nur Favoriten und Suchtreffer der aktiven Sportart
  const { sport } = useSport()
  const mine = (t: { id: string }) => sportOfId(t.id) === sport.id
  const favorites = useFavorites().favorites.filter(mine)
  const ids = favorites.map((f) => f.id)
  const [term, setTerm] = useState('')
  const raw = useTeamSearch(term)
  const search = { isLoading: raw.isLoading, data: raw.data?.filter(mine) }
  const racing = sport.id !== 'football'
  const tipCount = useTips().tips.length
  const searching = term.trim().length >= 2

  return (
    <>
      <PageHeader title="Favoriten">
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={racing ? 'Fahrer oder Team suchen' : 'Verein suchen'}
          enterKeyHint="search"
          // 16 px Schrift verhindert das automatische Zoomen von iOS Safari
          className="min-h-[44px] w-full rounded-lg bg-[var(--color-surface)] px-3 text-base outline-none"
        />
      </PageHeader>

      {!racing && !searching && (
        <Link to="/tipps" className="mx-4 mt-2 flex min-h-[52px] items-center rounded-xl bg-[var(--color-surface)] px-4 active:opacity-70">
          <span className="flex-1 font-medium">🎯 Tipp-Spiel</span>
          <span className="text-sm text-[var(--color-muted)]">{tipCount ? `${tipCount} Tipps` : 'Jetzt tippen'} ›</span>
        </Link>
      )}

      <div className="mx-4 mt-2">
        {searching ? (
          <>
            {search.isLoading && <Hint>Suche …</Hint>}
            {search.data && search.data.length === 0 && <Hint>{racing ? 'Nichts gefunden.' : 'Kein Verein gefunden.'}</Hint>}
            {search.data && search.data.length > 0 && <TeamList teams={search.data} />}
          </>
        ) : favorites.length === 0 ? (
          <Hint>Noch keine Favoriten. Suche oben nach {racing ? 'einem Fahrer oder Team' : 'deinem Verein'} und tippe auf den Stern.</Hint>
        ) : (
          <>
            <TeamList teams={favorites} />
            {calendarAvailable && !racing && (
              <div className="mt-4">
                <CalendarButton href={subscribeUrl(ids)}>Alle Favoriten im Kalender abonnieren</CalendarButton>
                <p className="mt-2 text-xs text-[var(--color-muted)]">
                  Nur angesetzte Spiele. Neu angesetzte Spiele, Verlegungen und Ergebnisse kommen automatisch dazu. Änderst du deine Favoriten,
                  lösche das alte Abo in der Kalender-App und abonniere neu.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
