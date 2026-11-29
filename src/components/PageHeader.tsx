import type { ReactNode } from 'react'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="pt-safe sticky top-0 z-10 bg-[var(--color-bg)]/90 backdrop-blur">
      <div className="px-4 pt-3 pb-2">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {children}
      </div>
    </header>
  )
}
