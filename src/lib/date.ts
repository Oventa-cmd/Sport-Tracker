export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function endOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' })
const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })

export const formatTime = (iso: string) => time.format(new Date(iso))
export const formatDay = (d: Date) => weekday.format(d)

export function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

const shortDate = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' })
export const formatShortDate = (iso: string) => shortDate.format(new Date(iso))

// Datum als YYYY-MM-DD in lokaler Zeit (für die URL und <input type="date">)
export function toDateParam(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function fromDateParam(s: string | null): Date | null {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return isNaN(d.getTime()) ? null : d
}

export function dayDiff(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400e3)
}

const wd = new Intl.DateTimeFormat('de-DE', { weekday: 'short' })
const dm = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' })
const long = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const weekdayShort = (d: Date) => wd.format(d).replace('.', '')
export const dayMonth = (d: Date) => dm.format(d)
export const formatLongDate = (d: Date) => long.format(d)

// "Gestern", "Heute", "Morgen" oder null
export function relativeDay(d: Date): string | null {
  const n = dayDiff(d, new Date())
  return n === -1 ? 'Gestern' : n === 0 ? 'Heute' : n === 1 ? 'Morgen' : null
}
