// OpenLigaDB liefert keine Spieluhr. Wir schätzen die Minute aus der Anstoßzeit:
// 1. Halbzeit ca. 47 min (inkl. Nachspielzeit), Pause 15 min, 2. Halbzeit ab ca. 62 min nach Anstoß.
// Wird bei jedem Neuladen frisch berechnet, nicht nur beim Sync.
export function liveMinuteLabel(startIso: string, now = Date.now()): string {
  const elapsed = Math.floor((now - Date.parse(startIso)) / 60_000)
  if (elapsed < 1) return "1'"
  if (elapsed <= 45) return `${elapsed}'`
  if (elapsed <= 47) return "45+'"
  if (elapsed < 62) return 'HZ'
  const second = 45 + (elapsed - 62) + 1
  return second <= 90 ? `${second}'` : "90+'"
}
