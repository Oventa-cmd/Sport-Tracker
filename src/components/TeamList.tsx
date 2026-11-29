import { Link } from 'react-router-dom'
import type { FavoriteTeam } from '../data/favorites'
import { teamPath } from '../lib/paths'
import { FavoriteStar } from './FavoriteStar'
import { TeamLogo } from './TeamLogo'

// Liste von Teams: Tippen öffnet den Spielplan, Stern merkt den Verein
export function TeamList({ teams }: { teams: FavoriteTeam[] }) {
  return (
    <ul className="divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
      {teams.map((t) => (
        <li key={t.id}>
          <Link to={teamPath(t.id)} className="flex min-h-[52px] items-center gap-3 pl-4">
            <TeamLogo url={t.logo_url} name={t.short_name ?? t.name} />
            <span className="flex-1 truncate">{t.name}</span>
            <FavoriteStar team={t} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
