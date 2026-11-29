import { useSyncExternalStore } from 'react'

// Einzelne Spiele, für die das Gerät Mitteilungen bekommen soll (lokal gespeichert).
// Mit Anstoßzeit, damit alte Spiele automatisch wegfallen.
export interface FollowedEvent { id: string; start_time: string }

const KEY = 'followed-events.v1'
const MAX_AGE = 24 * 3600e3 // einen Tag nach Anstoß aufräumen
const listeners = new Set<() => void>()

function read(): FollowedEvent[] {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '[]') as FollowedEvent[]
    return all.filter((e) => Date.parse(e.start_time) > Date.now() - MAX_AGE)
  } catch {
    return []
  }
}

let snapshot = read()

function write(next: FollowedEvent[]) {
  snapshot = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

export const followedEventIds = () => snapshot.map((e) => e.id)

export function setFollowed(e: FollowedEvent, on: boolean) {
  const rest = snapshot.filter((x) => x.id !== e.id)
  write(on ? [...rest, { id: e.id, start_time: e.start_time }] : rest)
}

export function useFollowedEvents() {
  const list = useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => snapshot)
  return { ids: list.map((e) => e.id), isFollowed: (id: string) => list.some((e) => e.id === id) }
}
