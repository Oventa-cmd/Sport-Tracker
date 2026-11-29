import { useFavorites, type FavoriteTeam } from '../data/favorites'

export function FavoriteStar({ team }: { team: FavoriteTeam }) {
  const { isFavorite, toggle } = useFavorites()
  const active = isFavorite(team.id)
  return (
    <button
      onClick={(e) => {
        e.preventDefault() // nicht den umgebenden Link auslösen
        toggle(team)
      }}
      aria-label={active ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
      aria-pressed={active}
      className="flex h-11 w-11 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"
        fill={active ? '#facc15' : 'none'} stroke={active ? '#facc15' : 'var(--color-muted)'}>
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z" />
      </svg>
    </button>
  )
}
