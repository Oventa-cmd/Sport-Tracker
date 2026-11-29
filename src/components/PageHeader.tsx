import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

interface Props {
  title: string
  back?: boolean
  action?: ReactNode
  children?: ReactNode
}

export function PageHeader({ title, back, action, children }: Props) {
  const navigate = useNavigate()
  return (
    <header className="pt-safe sticky top-0 z-10 bg-[var(--color-bg)]/90 backdrop-blur">
      {back && (
        <button
          onClick={() => (history.length > 1 ? navigate(-1) : navigate('/'))}
          className="flex min-h-[44px] items-center gap-1 px-3 text-[var(--color-accent)]"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
          Zurück
        </button>
      )}
      <div className={`flex items-center gap-3 px-4 pb-2 ${back ? 'pt-0' : 'pt-3'}`}>
        <h1 className={`flex-1 truncate font-bold tracking-tight ${back ? "text-2xl" : "text-3xl"}`}>{title}</h1>
        {action}
      </div>
      {children && <div className="px-4 pb-2">{children}</div>}
    </header>
  )
}
