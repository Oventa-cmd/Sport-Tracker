import { PageHeader } from '../components/PageHeader'

// Platzhalter. Liste und Tabellen kommen in Meilenstein 3.
const planned = [
  '1. Bundesliga', '2. Bundesliga', '3. Liga', 'DFB-Pokal',
  'Champions League', 'Europa League', 'Conference League',
  'Länderspiele', 'EM', 'WM', 'Nations League',
]

export function CompetitionsPage() {
  return (
    <>
      <PageHeader title="Wettbewerbe" />
      <ul className="mx-4 mt-2 divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
        {planned.map((name) => (
          <li key={name} className="flex min-h-[44px] items-center px-4">{name}</li>
        ))}
      </ul>
    </>
  )
}
