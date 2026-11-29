-- Erinnerung 30 Minuten vor Anpfiff/Rennstart
alter table push_subscription add column if not exists notify_soon boolean not null default true;
