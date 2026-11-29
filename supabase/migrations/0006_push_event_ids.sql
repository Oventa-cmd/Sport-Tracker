-- Benachrichtigungen auch für einzelne Spiele (nicht nur Favoriten-Vereine)
alter table push_subscription add column if not exists event_ids text[] not null default '{}';
create index if not exists push_subscription_event_ids_idx on push_subscription using gin (event_ids);
