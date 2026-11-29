-- Streckenlayouts für Rennen (SVG-Pfad im Feld 0..100), Schlüssel ist event.venue.
-- Quellen: bacinger/f1-circuits (MIT) und OpenStreetMap (ODbL), siehe Function sync-tracks.
create table if not exists track (
  venue      text primary key,
  path       text not null,
  length_m   integer,
  source     text not null,
  updated_at timestamptz not null default now()
);
alter table track enable row level security;
create policy "public read" on track for select using (true);
