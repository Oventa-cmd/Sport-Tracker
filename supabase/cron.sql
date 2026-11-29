-- Ruft die Edge Function "sync-football" alle 2 Minuten auf.
-- Einmalig im Supabase SQL-Editor ausführen.
-- Vorher DEIN-PROJEKT und DEIN-ANON-KEY ersetzen (Project Settings > API).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('https://DEIN-PROJEKT.supabase.co', 'project_url');
select vault.create_secret('DEIN-ANON-KEY', 'anon_key');

select cron.schedule(
  'sync-football',
  '*/2 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/sync-football',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'anon_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

-- Motorsport (F1, MotoGP) alle 10 Minuten
select cron.schedule(
  'sync-sports',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/sync-sports',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'anon_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  );
  $$
);

