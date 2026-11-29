import type { TabRoot } from './nav'

const tabs: { to: TabRoot; label: string; icon: string }[] = [
  { to: '/', label: 'Heute', icon: 'M12 3v2m0 14v2M5 12H3m18 0h-2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z' },
  { to: '/wettbewerbe', label: 'Wettbewerbe', icon: 'M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3' },
  { to: '/favoriten', label: 'Favoriten', icon: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z' },
  { to: '/einstellungen', label: 'Einstellungen', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z' },
]

// Untere Tab-Leiste wie in nativen iOS-Apps. Touch-Ziele min. 44 px hoch.
// Jeder Tab merkt sich seine letzte Seite; nochmal tippen = zum Anfang / nach oben.
export function TabBar({ active, onSelect }: { active: TabRoot; onSelect: (t: TabRoot) => void }) {
  return (
    <nav className="pb-safe px-safe border-t border-black/10 bg-[var(--color-bg)]/90 backdrop-blur dark:border-white/10">
      <ul className="grid grid-cols-4">
        {tabs.map((t) => {
          const isActive = t.to === active
          return (
            <li key={t.to}>
              <a
                href={t.to}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  onSelect(t.to)
                }}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] transition-colors select-none active:opacity-60 ${
                  isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill={isActive ? 'currentColor' : 'none'} fillOpacity={0.15} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                  <path d={t.icon} />
                </svg>
                {t.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
