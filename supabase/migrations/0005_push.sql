-- Meilenstein 5: Web-Push (in Supabase als zwei Migrationen eingespielt, hier zusammengefasst)

-- Push-Abos je Gerät (ohne Login). Nur das Backend (service_role) darf lesen/schreiben.
create table push_subscription (
  endpoint       text primary key,
  p256dh         text not null,
  auth           text not null,
  team_ids       text[] not null default '{}',
  notify_kickoff boolean not null default true,
  notify_goals   boolean not null default true,
  notify_final   boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index push_subscription_team_ids_idx on push_subscription using gin (team_ids);
alter table push_subscription enable row level security;

-- Merkt sich gesendete Meldungen, damit nichts doppelt kommt (z. B. "oldb:match:1|goal|oldb:goal:5")
create table notification_log (
  key        text primary key,
  event_id   text not null,
  created_at timestamptz not null default now()
);
alter table notification_log enable row level security;
-- Startmarke: verhindert, dass der erste Lauf alte Meldungen nur "einsammelt"
insert into notification_log (key, event_id) values ('init', 'init') on conflict do nothing;

-- VAPID-Schlüssel erzeugt das Backend selbst und legt sie im Vault ab.
-- So läuft der private Schlüssel nie durch Frontend, Repo oder Chat.
create or replace function public.get_vapid_keys()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'public', (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public_key' limit 1),
    'private_jwk', (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_private_jwk' limit 1)
  )
$$;

create or replace function public.set_vapid_keys(public_key text, private_jwk text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- nur einmal setzen, nie überschreiben
  if exists (select 1 from vault.secrets where name = 'vapid_private_jwk') then
    return;
  end if;
  perform vault.create_secret(public_key, 'vapid_public_key');
  perform vault.create_secret(private_jwk, 'vapid_private_jwk');
end
$$;

revoke all on function public.get_vapid_keys() from public, anon, authenticated;
revoke all on function public.set_vapid_keys(text, text) from public, anon, authenticated;
grant execute on function public.get_vapid_keys() to service_role;
grant execute on function public.set_vapid_keys(text, text) to service_role;
