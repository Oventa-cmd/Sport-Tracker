-- Meilenstein 6: Motorsport (F1, MotoGP) und Darts im selben Modell
insert into sport (id, name) values ('motogp', 'MotoGP'), ('darts', 'Darts') on conflict (id) do nothing;

-- Art der Session bei Rennen ('race', 'sprint'), sonst null
alter table event add column if not exists session text;
-- Zusatzinfos je Teilnehmer: Zeit, Status, Team/Hersteller, Startplatz, Punkte
alter table event_participant add column if not exists details jsonb;
-- Zusatzinfos je Tabellenzeile (z. B. Team eines Fahrers)
alter table standing add column if not exists details jsonb;

-- Spiele/Rennen für die App, neue Spalten am Ende (create or replace erlaubt nur Anhängen)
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
  e.time_confirmed,
  e.session,
  c.sport_id,
  -- Die ersten drei bei Rennen
  (select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'short_name', t.short_name,
                                       'position', p.position) order by p.position)
     from event_participant p join team t on t.id = p.team_id
    where p.event_id = e.id and p.role = 'participant' and p.position between 1 and 3) as podium
from event e
join season s on s.id = e.season_id
join competition c on c.id = s.competition_id;

create or replace view team_event with (security_invoker = true) as
select p.team_id, v.*
from event_participant p
join event_view v on v.id = p.event_id;

-- Ergebnisliste eines Rennens
create or replace view event_result with (security_invoker = true) as
select p.event_id, p.team_id, p.position, p.score as points, p.details,
       t.name, t.short_name, t.country, t.logo_url
from event_participant p
join team t on t.id = p.team_id
where p.role = 'participant';

create or replace view standing_view with (security_invoker = true) as
select s.competition_id, st.season_id, st.team_id, st.rank, st.played, st.won, st.drawn, st.lost,
       st.goals_for, st.goals_against, st.points, t.name, t.short_name, t.logo_url,
       st.details, t.kind
from standing st
join season s on s.id = st.season_id and s.is_current
join team t on t.id = st.team_id;

grant select on event_result to anon, authenticated;
