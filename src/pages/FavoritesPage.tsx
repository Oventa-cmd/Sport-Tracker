import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { TeamList } from '../components/TeamList'
import { useFavorites } from '../data/favorites'
import { useTeamSearch } from '../data/queries'

export function FavoritesPage() {
  const { favorites } = useFavorites()
  const [term, setTerm] = useState('')
  const search = useTeamSearch(term)
  const searching = term.trim().length >= 2

  return (
    <>
      <PageHeader title="Favoriten">
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Verein suchen"
          enterKeyHint="search"
          // 16 px Schrift verhindert das automatische Zoomen von iOS Safari
          className="min-h-[44px] w-full rounded-lg bg-[var(--color-surface)] px-3 text-base outline-none"
        />
      </PageHeader>

      <div className="mx-4 mt-2">
        {searching ? (
          <>
            {search.isLoading && <Hint>Suche …</Hint>}
            {search.data && search.data.length === 0 && <Hint>Kein Verein gefunden.</Hint>}
            {search.data && search.data.length > 0 && <TeamList teams={search.data} />}
          </>
        ) : favorites.length === 0 ? (
          <Hint>Noch keine Favoriten. Suche oben nach deinem Verein und tippe auf den Stern.</Hint>
        ) : (
          <TeamList teams={favorites} />
        )}
      </div>
    </>
  )
}
