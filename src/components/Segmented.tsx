interface Props<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

// iOS-artige Umschaltleiste
export function Segmented<T extends string>({ value, options, onChange }: Props<T>) {
  return (
    <div className="grid rounded-lg bg-[var(--color-surface)] p-1 text-sm font-medium"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-[36px] rounded-md ${value === o.value ? 'bg-[var(--color-bg)] shadow-sm' : 'text-[var(--color-muted)]'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
