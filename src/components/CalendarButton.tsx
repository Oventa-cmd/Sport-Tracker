import type { ReactNode } from 'react'

const icon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
  </svg>
)

// Großer, gut tippbarer Link-Button
export function CalendarButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener"
      className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--color-surface)] px-4 font-medium text-[var(--color-accent)]">
      {icon}
      {children}
    </a>
  )
}
