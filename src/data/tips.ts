import { useSyncExternalStore } from 'react'

// Tipp-Spiel, lokal auf dem Gerät. Punkte: exakt 3, richtige Tordifferenz 2, richtige Tendenz 1.
export interface Tip { id: string; start_time: string; h: number; a: number }

const KEY = 'tips.v1'
const listeners = new Set<() => void>()
const read = (): Tip[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Tip[] } catch { return [] }
}
let snapshot = read()

export function setTip(t: Tip) {
  snapshot = [...snapshot.filter((x) => x.id !== t.id), t]
  localStorage.setItem(KEY, JSON.stringify(snapshot))
  listeners.forEach((l) => l())
}

export function useTips() {
  const tips = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => snapshot)
  return { tips, tipOf: (id: string) => tips.find((t) => t.id === id) }
}

export function tipPoints(t: { h: number; a: number }, h: number, a: number): number {
  if (t.h === h && t.a === a) return 3
  if (t.h - t.a === h - a) return 2
  return Math.sign(t.h - t.a) === Math.sign(h - a) ? 1 : 0
}
