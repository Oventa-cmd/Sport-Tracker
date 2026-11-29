// Links zur Kalender-Funktion in Supabase (supabase/functions/calendar)
const base = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/calendar`

// Einzelnes Spiel: https-Link, iOS fragt "Zum Kalender hinzufügen?"
export const eventIcsUrl = (eventId: string) => `${base}?event=${encodeURIComponent(eventId)}`

// Abo: webcal:// öffnet in iOS den Dialog "Kalenderabo hinzufügen".
// Der Kalender lädt den Spielplan danach selbstständig neu.
export const subscribeUrl = (teamIds: string[]) =>
  `${base}?teams=${teamIds.map(encodeURIComponent).join(',')}`.replace(/^https?:/, 'webcal:')

export const calendarAvailable = Boolean(import.meta.env.VITE_SUPABASE_URL)
