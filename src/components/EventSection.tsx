import type { ReactNode } from 'react'

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mx-4 mt-4 overflow-hidden rounded-xl bg-[var(--color-surface)]">
      {title && (
        <h2 className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">{title}</h2>
      )}
      <div className="divide-y divide-black/5 dark:divide-white/5">{children}</div>
    </section>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="p-4 text-[var(--color-muted)]">{children}</p>
}
