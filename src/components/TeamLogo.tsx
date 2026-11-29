// Logos nur aus API-Daten. Fehlt eines, zeigen wir das Kürzel.
export function TeamLogo({ url, name }: { url: string | null; name: string }) {
  if (url) {
    return <img src={url} alt="" loading="lazy" className="h-6 w-6 object-contain" />
  }
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-[8px] font-semibold text-[var(--color-muted)]">
      {name.slice(0, 4).toUpperCase()}
    </span>
  )
}
