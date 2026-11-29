import { useTracks } from '../data/queries'

// Streckenlayout als Linie (Quellen: bacinger/f1-circuits, OpenStreetMap)
export function TrackMap({ venue, className = 'h-10 w-10', strokeWidth = 5 }: { venue?: string | null; className?: string; strokeWidth?: number }) {
  const track = useTracks().data?.get(venue ?? '')
  if (!track?.path) return null
  return (
    <svg viewBox="-4 -4 108 108" className={`shrink-0 ${className}`} role="img" aria-label="Streckenlayout">
      <path d={track.path} fill="none" stroke="var(--color-accent)" strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function useTrackLength(venue?: string | null) {
  const t = useTracks().data?.get(venue ?? '')
  const m = t?.path ? t.length_m : null
  return m ? `${(m / 1000).toLocaleString('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} km` : null
}
