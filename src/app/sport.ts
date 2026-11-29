// Aktive Sportart (Drehteller unten). Die App zeigt immer nur eine Sportart.
import { useSyncExternalStore } from 'react'

export interface SportDef {
  id: 'football' | 'formula1' | 'motogp'
  label: string
  icon: string
  title: string // Überschrift der Startseite
  prefix: string // ID-Präfix der Spiele/Teams in der DB
  noun: string // "Spiele" oder "Rennen"
  accent: { light: string; dark: string }
}

export const SPORTS: SportDef[] = [
  { id: 'football', label: 'Fußball', icon: '⚽', title: 'Fußball', prefix: 'oldb:', noun: 'Spiele', accent: { light: '#16a34a', dark: '#22c55e' } },
  { id: 'formula1', label: 'Formel 1', icon: '🏎️', title: 'Formel 1', prefix: 'f1:', noun: 'Rennen', accent: { light: '#dc2626', dark: '#f87171' } },
  { id: 'motogp', label: 'MotoGP', icon: '🏍️', title: 'MotoGP', prefix: 'motogp:', noun: 'Rennen', accent: { light: '#ea580c', dark: '#fb923c' } },
]

// Zu welcher Sportart gehört eine ID? (am Präfix erkennbar)
export function sportOfId(id: string): SportDef['id'] {
  if (id.startsWith('f1:')) return 'formula1'
  if (id.startsWith('motogp:')) return 'motogp'
  return 'football'
}

const KEY = 'sport.v1'
const listeners = new Set<() => void>()
let current: { index: number; dir: 'forward' | 'back' | null } = {
  index: Math.max(0, SPORTS.findIndex((s) => s.id === localStorage.getItem(KEY))),
  dir: null,
}

const dark = window.matchMedia('(prefers-color-scheme: dark)')
function applyAccent() {
  const s = SPORTS[current.index]
  document.documentElement.style.setProperty('--color-accent', dark.matches ? s.accent.dark : s.accent.light)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark.matches ? '#0b0f14' : '#ffffff')
}
applyAccent()
dark.addEventListener('change', applyAccent)

// step: +1 = nach rechts weiter, -1 = zurück (endlos im Kreis)
export function turnSport(step: number) {
  const n = SPORTS.length
  current = { index: (((current.index + step) % n) + n) % n, dir: step > 0 ? 'forward' : 'back' }
  localStorage.setItem(KEY, SPORTS[current.index].id)
  applyAccent()
  listeners.forEach((l) => l())
}

export function useSport() {
  const state = useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => current)
  return { sport: SPORTS[state.index], index: state.index, dir: state.dir }
}
