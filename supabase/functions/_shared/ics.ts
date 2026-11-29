// Erzeugt iCalendar-Dateien (RFC 5545), die der iPhone-Kalender versteht.

export interface IcsEvent {
  uid: string
  start: string // ISO, UTC
  durationMinutes: number
  summary: string
  description?: string
  location?: string | null
  updated?: string
  // Ganztägig von start (Datum) bis endDate (exklusiv), wenn die Uhrzeit noch offen ist
  allDayUntil?: string
}

// Sonderzeichen nach RFC 5545 maskieren
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

// 20261129T163000Z
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

// 20261129 (Datum in deutscher Zeit)
const day = (iso: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(iso)).replace(/-/g, '')

// Zeilen länger als 75 Bytes umbrechen (Fortsetzung beginnt mit Leerzeichen)
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line)
  if (bytes.length <= 75) return line
  const parts: string[] = []
  let current = ''
  let size = 0
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length
    if (size + n > (parts.length === 0 ? 75 : 74)) {
      parts.push(current)
      current = ''
      size = 0
    }
    current += ch
    size += n
  }
  parts.push(current)
  return parts.join('\r\n ')
}

export function buildCalendar(name: string, events: IcsEvent[]): string {
  const now = stamp(new Date().toISOString())
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sport Tracker//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
    'X-WR-TIMEZONE:Europe/Berlin',
    // Abo: alle 6 Stunden aktualisieren
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
  ]
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${now}`,
      `LAST-MODIFIED:${stamp(e.updated ?? new Date().toISOString())}`,
      ...(e.allDayUntil
        ? [`DTSTART;VALUE=DATE:${day(e.start)}`, `DTEND;VALUE=DATE:${day(e.allDayUntil)}`, 'TRANSP:TRANSPARENT']
        : [`DTSTART:${stamp(e.start)}`, `DURATION:PT${e.durationMinutes}M`]),
      `SUMMARY:${esc(e.summary)}`,
    )
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`)
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
