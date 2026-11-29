-- false = Anstoßzeit ist nur ein Platzhalter (Spieltag noch nicht genau terminiert)
alter table event add column time_confirmed boolean not null default true;

-- Views um die neue Spalte erweitern. "create or replace" erlaubt neue Spalten nur am Ende,
-- darum hier die alten Spalten einzeln und time_confirmed zuletzt.
create or replace view event_view with (security_invoker = true) as
select
  e.id, e.season_id, e.round, e.start_time, e.status, e.minute, e.venue, e.updated_at,
  jsonb_build_object('id', c.id, 'name', c.name, 'short_name', c.short_name,
                     'logo_url', c.logo_url, 'sort_order', c.sort_order) as competition,
  (select jsonb_build_object('id', t.id, 'name', t.name, 'short_name', t.short_name,
                             'logo_url', t.logo_url, 'score', p.score)
     from event_participant p join team t on t.id = p.team_id
    where p.event_id = e.id and p.role = 'home') as home,
  (select jsonb_build_object('id', t.id, 'name', t.name, 'short_name', t.short_name,
                             'logo_url', t.logo_url, 'score', p.score)
     from event_participant p join team t on t.id = p.team_id
    where p.event_id = e.id and p.role = 'away') as away,
  e.time_confirmed
from event e
join season s on s.id = e.season_id
join competition c on c.id = s.competition_id;

create or replace view team_event with (security_invoker = true) as
select p.team_id, v.*
from event_participant p
join event_view v on v.id = p.event_id;

-- Sofort für vorhandene Daten setzen (der Sync hält es danach aktuell)
update event e set time_confirmed = false
from (
  select season_id, round from event
  where status = 'scheduled'
  group by season_id, round
  having count(*) >= 3 and count(distinct start_time) = 1
) r
where e.season_id = r.season_id and e.round = r.round and e.status = 'scheduled';
