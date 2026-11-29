import { useSyncExternalStore } from 'react'
import type { Team } from '../domain/types'

// Favoriten liegen lokal auf dem Gerät (localStorage).
// Ist Push aktiv, bekommt der Server die Favoriten-IDs mit dem Push-Abo (src/lib/push.ts).
export type FavoriteTeam = Pick<Team, 'id' | 'name' | 'short_name' | 'logo_url'>

const KEY = 'favorites.v1'
const listeners = new Set<() => void>()

function read(): FavoriteTeam[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as FavoriteTeam[]
  } catch {
    return []
  }
}

let snapshot = read()

function write(next: FavoriteTeam[]) {
  snapshot = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, () => snapshot)
  return {
    favorites,
    ids: favorites.map((f) => f.id),
    isFavorite: (id: string) => favorites.some((f) => f.id === id),
    toggle: (team: FavoriteTeam) =>
      write(
        favorites.some((f) => f.id === team.id)
          ? favorites.filter((f) => f.id !== team.id)
          : [...favorites, { id: team.id, name: team.name, short_name: team.short_name, logo_url: team.logo_url }],
      ),
  }
}
