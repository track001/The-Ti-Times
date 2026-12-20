-- Apply once after deploying the shared newspaper-job-watch Edge Function.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.schedule('newspaper-job-watch-background','*/15 * * * *',$job$
 select net.http_post(
 url:='https://txlqcasoytjcczckmcps.supabase.co/functions/v1/newspaper-job-watch',
 headers:=jsonb_build_object('Content-Type','application/json','x-jobwatch-cron',(select decrypted_secret from vault.decrypted_secrets where name='newspaper_jobwatch_cron')),
 body:='{}'::jsonb,timeout_milliseconds:=120000);
 $job$);
