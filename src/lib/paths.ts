// IDs enthalten ":" (z. B. "oldb:team:40"), darum kodieren
export const teamPath = (id: string) => `/team/${encodeURIComponent(id)}`
export const competitionPath = (id: string) => `/wettbewerbe/${encodeURIComponent(id)}`
export const eventPath = (id: string) => `/spiel/${encodeURIComponent(id)}`
