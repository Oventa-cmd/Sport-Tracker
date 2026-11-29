-- Generisches Datenmodell für alle Sportarten.
-- IDs sind Text im Format "<quelle>:<id>", z. B. "oldb:team:40".
-- So kann der Sync ohne Nachschlagen per Upsert schreiben.

create table sport (
  id   text primary key,          -- 'football', 'formula1' …
  name text not null
);

insert into sport (id, name) values
  ('football', 'Fußball'),
  ('formula1', 'Formel 1'),
  ('basketball', 'Basketball'),
  ('handball', 'Handball');

create table competition (
  id         text primary key,
  sport_id   text not null references sport(id),
  name       text not null,
  short_name text,
  type       text not null check (type in ('league','cup','tournament','friendly','series')),
  country    text,
  logo_url   text,
  sort_order int not null default 100
);

create table season (
  id             text primary key,
  competition_id text not null references competition(id) on delete cascade,
  label          text not null,
  starts_on      date,
  ends_on        date,
  is_current     boolean not null default false
);

create table team (
  id         text primary key,
  sport_id   text not null references sport(id),
  name       text not null,
  short_name text,
  kind       text not null default 'club' check (kind in ('club','national','driver','constructor')),
  country    text,
  logo_url   text
);

create table event (
  id         text primary key,
  season_id  text not null references season(id) on delete cascade,
  round      text,
  start_time timestamptz not null,
  status     text not null default 'scheduled'
             check (status in ('scheduled','live','finished','postponed','cancelled')),
  minute     int,
  venue      text,
  updated_at timestamptz not null default now()
);
create index event_start_time_idx on event (start_time);
create index event_season_idx on event (season_id);

create table event_participant (
  event_id text not null references event(id) on delete cascade,
  team_id  text not null references team(id),
  role     text not null check (role in ('home','away','participant')),
  score    int,
  position int,
  primary key (event_id, team_id)
);
create index event_participant_team_idx on event_participant (team_id);

create table event_incident (
  id       text primary key,
  event_id text not null references event(id) on delete cascade,
  team_id  text references team(id),
  minute   int,
  type     text not null check (type in ('goal','own_goal','penalty','yellow','red','substitution','other')),
  player   text,
  details  jsonb
);
create index event_incident_event_idx on event_incident (event_id);
create index event_incident_team_idx on event_incident (team_id);

create table standing (
  season_id     text not null references season(id) on delete cascade,
  team_id       text not null references team(id),
  rank          int not null,
  played        int not null default 0,
  won           int not null default 0,
  drawn         int not null default 0,
  lost          int not null default 0,
  goals_for     int not null default 0,
  goals_against int not null default 0,
  points        int not null default 0,
  primary key (season_id, team_id)
);
create index standing_team_idx on standing (team_id);

-- Verknüpft unsere IDs mit den IDs anderer Anbieter (football-data.org, API-Football …)
create table external_ref (
  entity_type text not null check (entity_type in ('competition','season','team','event')),
  entity_id   text not null,
  provider    text not null,
  provider_id text not null,
  primary key (provider, entity_type, provider_id)
);

-- Fertige Sicht für die App: ein Spiel mit Wettbewerb, Heim- und Auswärtsteam
create view event_view with (security_invoker = true) as
select
  e.*,
  jsonb_build_object('id', c.id, 'name', c.name, 'short_name', c.short_name,
                     'logo_url', c.logo_url, 'sort_order', c.sort_order) as competition,
  (select jsonb_build_object('id', t.id, 'name', t.name, 'short_name', t.short_name,
                             'logo_url', t.logo_url, 'score', p.score)
     from event_participant p join team t on t.id = p.team_id
    where p.event_id = e.id and p.role = 'home') as home,
  (select jsonb_build_object('id', t.id, 'name', t.name, 'short_name', t.short_name,
                             'logo_url', t.logo_url, 'score', p.score)
     from event_participant p join team t on t.id = p.team_id
    where p.event_id = e.id and p.role = 'away') as away
from event e
join season s on s.id = e.season_id
join competition c on c.id = s.competition_id;

-- Sicherheit: Alle dürfen lesen, nur das Backend (Service-Role-Key) darf schreiben.
alter table sport             enable row level security;
alter table competition       enable row level security;
alter table season            enable row level security;
alter table team              enable row level security;
alter table event             enable row level security;
alter table event_participant enable row level security;
alter table event_incident    enable row level security;
alter table standing          enable row level security;
alter table external_ref      enable row level security;

create policy "public read" on sport             for select using (true);
create policy "public read" on competition       for select using (true);
create policy "public read" on season            for select using (true);
create policy "public read" on team              for select using (true);
create policy "public read" on event             for select using (true);
create policy "public read" on event_participant for select using (true);
create policy "public read" on event_incident    for select using (true);
create policy "public read" on standing          for select using (true);
