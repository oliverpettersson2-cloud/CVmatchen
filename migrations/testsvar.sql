-- Svar från testare på /test. Anonyma: ingen IP, inget användar-id, ingen e-post.
-- Skrivs bara av api/testsvar.js (service role). Läses av admin_tratt i api/supabase.js.
create table if not exists public.test_svar (
  id bigserial primary key,
  skapad_at timestamptz not null default now(),
  enhet text check (enhet in ('iphone', 'android', 'dator')),
  svar jsonb not null check (pg_column_size(svar) <= 8000)
);
create index if not exists test_svar_skapad on public.test_svar (skapad_at);
alter table public.test_svar enable row level security;
revoke all on public.test_svar from anon, authenticated;
