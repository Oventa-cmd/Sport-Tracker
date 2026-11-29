import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Hint } from '../components/EventSection'
import { TeamLogo } from '../components/TeamLogo'
import { useEvent } from '../data/queries'
import { liveMinuteLabel } from '../lib/liveMinute'
import { teamPath } from '../lib/paths'
import { calendarAvailable, eventIcsUrl } from '../lib/calendar'
import { CalendarButton } from '../components/CalendarButton'
import { FollowBell } from '../components/FollowBell'
import { useFavorites } from '../data/favorites'
import { RaceHeader, RaceResults } from '../components/RaceDetail'
import { F1Weekend } from '../components/F1Weekend'
import { HeadToHead } from '../components/HeadToHead'
import { TipBox } from '../components/TipBox'
import type { EventIncident, EventWithTeams } from '../domain/types'

const dateTime = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

const dateOnly = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })

function TeamHead({ team }: { team: EventWithTeams['home'] }) {
  if (!team) return <div className="flex-1 text-center text-[var(--color-muted)]">offen</div>
  return (
    <Link to={teamPath(team.id)} className="flex flex-1 flex-col items-center gap-2 text-center">
      <span className="scale-[1.75] py-2"><TeamLogo url={team.logo_url} name={team.short_name ?? team.name} /></span>
      <span className="text-sm leading-tight font-medium">{team.name}</span>
    </Link>
  )
}

function statusText(e: EventWithTeams): string {
  switch (e.status) {
    case 'live': return liveMinuteLabel(e.start_time)
    case 'finished': return 'Beendet'
    case 'postponed': return 'Verlegt'
    case 'cancelled': return 'Abgesagt'
    default:
      if (e.time_confirmed === false) return 'Anstoß offen'
      return 'Anstoß ' + new Date(e.start_time).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  }
}

const typeLabel: Record<string, string> = { penalty: 'Elfmeter', own_goal: 'Eigentor' }

function IncidentRow({ i, homeId }: { i: EventIncident; homeId?: string }) {
  // Eigentor zählt für den Gegner; team_id ist bei uns schon das begünstigte Team
  const home = i.team_id === homeId
  const score = typeof i.details?.score === 'string' ? i.details.score : ''
  const text = (
    <span className="min-w-0">
      <span className="block truncate font-medium">{i.player ?? 'Tor'}</span>
      {typeLabel[i.type] && <span className="block text-xs text-[var(--color-muted)]">{typeLabel[i.type]}</span>}
    </span>
  )
  return (
    <li className="flex min-h-[52px] items-center gap-3 px-4">
      <span className="w-9 shrink-0 text-sm tabular-nums text-[var(--color-muted)]">{i.minute != null ? `${i.minute}'` : ''}</span>
      <span className={`flex min-w-0 flex-1 items-center gap-2 ${home ? '' : 'flex-row-reverse text-right'}`}>
        <span aria-hidden="true">⚽</span>
        {text}
      </span>
      <span className="w-10 shrink-0 text-right font-semibold tabular-nums">{score}</span>
    </li>
  )
}

export function EventPage() {
  const id = decodeURIComponent(useParams().id ?? '')
  const { data, isLoading, error, dataUpdatedAt } = useEvent(id)
  const e = data?.event
  const showScore = e && (e.status === 'live' || e.status === 'finished')
  // Neueste Ereignisse oben, wie in einem Ticker
  const incidents = [...(data?.incidents ?? [])].reverse()
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])
  const { ids: favIds } = useFavorites()
  const viaFavorite = !!e && [e.home?.id, e.away?.id].some((x) => x && favIds.includes(x))
  // Glocke nur für Spiele, die noch nicht vorbei sind
  const canFollow = !!e && (e.status === 'scheduled' || e.status === 'live')

  return (
    <>
      <PageHeader title={e?.competition.name ?? 'Spiel'} back
        action={canFollow && !viaFavorite && e ? <FollowBell e={e} onMessage={setToast} /> : undefined} />
      {toast && (
        <div role="status" className="anim-forward mx-4 mt-2 rounded-xl bg-[var(--color-surface)] px-4 py-3 text-sm font-medium">
          {toast}
        </div>
      )}
      {isLoading && <Hint>Lade Spiel …</Hint>}
      {error && <Hint>Konnte Spiel nicht laden.</Hint>}
      {data && !e && <Hint>Spiel nicht gefunden.</Hint>}
      {e && (
        <>
          {e.session ? <RaceHeader e={e} /> : (
          <section className="mx-4 mt-2 rounded-xl bg-[var(--color-surface)] p-4">
            <p className="text-center text-xs text-[var(--color-muted)]">
              {e.round ? `${e.round} · ` : ''}
              {e.time_confirmed === false
                ? `um den ${dateOnly.format(new Date(e.start_time))}, noch nicht terminiert`
                : dateTime.format(new Date(e.start_time))}
            </p>
            <div className="mt-3 flex items-start gap-2">
              <TeamHead team={e.home} />
              <div className="flex w-24 flex-col items-center pt-2">
                <span className="text-4xl font-bold tabular-nums">
                  {showScore ? `${e.home?.score ?? 0}:${e.away?.score ?? 0}` : '-:-'}
                </span>
                <span className={`mt-1 text-sm ${e.status === 'live' ? 'font-semibold text-[var(--color-live)]' : 'text-[var(--color-muted)]'}`}>
                  {statusText(e)}
                </span>
              </div>
              <TeamHead team={e.away} />
            </div>
            {e.venue && <p className="mt-3 text-center text-xs text-[var(--color-muted)]">{e.venue}</p>}
          </section>
          )}

          {calendarAvailable && e.status === 'scheduled' && e.time_confirmed !== false && (
            <div className="mx-4 mt-3">
              <CalendarButton href={eventIcsUrl(e.id)}>Zum Kalender hinzufügen</CalendarButton>

            </div>
          )}

          {!e.session && <TipBox e={e} />}

          {canFollow && viaFavorite && (
            <p className="mx-4 mt-3 text-xs text-[var(--color-muted)]">
              Mitteilungen kommen über deinen Favoriten, wenn sie in den Einstellungen an sind.
            </p>
          )}

          {e.status === 'scheduled' && e.time_confirmed === false && (
            <p className="mx-4 mt-3 text-xs text-[var(--color-muted)]">
              {e.session ? 'Zeitplan noch nicht veröffentlicht.' : 'Noch nicht angesetzt.'} Zum Kalender hinzufügen geht, sobald die Startzeit feststeht.
            </p>
          )}

          {e.session && e.id.startsWith('f1:') && e.status === 'scheduled' && <F1Weekend eventId={e.id} highlightIds={favIds} />}

          <h2 className="mx-4 mt-5 mb-1 text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase">{e.session ? 'Ergebnis' : 'Ticker'}</h2>
          {e.session ? <RaceResults e={e} highlightIds={favIds} /> : incidents.length > 0 ? (
            <ul className="mx-4 divide-y divide-black/5 overflow-hidden rounded-xl bg-[var(--color-surface)] dark:divide-white/5">
              {incidents.map((i) => <IncidentRow key={i.id} i={i} homeId={e.home?.id} />)}
            </ul>
          ) : (
            <Hint>{e.status === 'scheduled' ? 'Das Spiel hat noch nicht begonnen.' : 'Noch keine Tore.'}</Hint>
          )}
          {!e.session && e.home && e.away && <HeadToHead home={e.home} away={e.away} currentId={e.id} />}
          {e.session && e.id.startsWith('f1:') && e.status !== 'scheduled' && <F1Weekend eventId={e.id} highlightIds={favIds} />}
          <p className="p-4 text-center text-xs text-[var(--color-muted)]">
            {e.status === 'live' && !e.session && 'Aktualisiert alle 30 Sekunden. Minute geschätzt. '}
            {dataUpdatedAt > 0 && `Stand ${new Date(dataUpdatedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`}
          </p>
        </>
      )}
    </>
  )
}
