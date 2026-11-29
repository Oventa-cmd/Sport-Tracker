interface Props<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

// iOS-artige Umschaltleiste mit gleitender Markierung
export function Segmented<T extends string>({ value, options, onChange }: Props<T>) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className="relative grid rounded-lg bg-[var(--color-surface)] p-1 text-sm font-medium"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 rounded-md bg-[var(--color-bg)] shadow-sm transition-transform duration-200 ease-out"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${idx * 100}%)` }} />
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`relative min-h-[36px] rounded-md transition-colors ${value === o.value ? '' : 'text-[var(--color-muted)]'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
