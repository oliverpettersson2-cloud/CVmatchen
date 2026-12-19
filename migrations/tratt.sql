-- Tratten: anonyma räknare från besök till konto, matchning och Plus.
-- Inga personuppgifter: ingen IP, inget användar-id, inget sessions-id.
-- Skrivs bara av api/tratt.js (service role). Läses av admin_tratt i api/supabase.js.
create table if not exists public.tratt_handelser (
  id bigserial primary key,
  skapad_at timestamptz not null default now(),
  handelse text not null check (char_length(handelse) <= 40),
  kalla text check (char_length(kalla) <= 90),
  enhet text check (enhet in ('mobil', 'dator', 'webb')),
  produkt text check (produkt in ('privat', 'kommun'))
);
create index if not exists tratt_handelser_skapad on public.tratt_handelser (skapad_at);
alter table public.tratt_handelser enable row level security;
revoke all on public.tratt_handelser from anon, authenticated;

-- Summering för siffervyn (security definer: läser auth.users; bara service_role får köra den): antal per steg för perioderna idag, 7 och 30 dagar
create or replace function public.tratt_summering()
returns table (steg text, idag bigint, dagar7 bigint, dagar30 bigint)
language sql stable security definer set search_path = public as $$
  with h as (
    select handelse as steg, skapad_at as t from tratt_handelser where skapad_at >= now() - interval '30 days'
    union all select 'hemskarm_oppnad', skapad_at from tratt_handelser where kalla = 'hemskarm' and handelse in ('app_oppnad', 'inloggning') and skapad_at >= now() - interval '30 days'
    union all select 'nya_konton', created_at from auth.users where created_at >= now() - interval '30 days'
    union all select 'aktiva_matchare', saved_at from matched_cvs where saved_at >= now() - interval '30 days'
    union all select 'plus_' || steg, skapad_at from plus_intresse where skapad_at >= now() - interval '30 days'
    union all select 'plus_kopt', skapad_at from plus_kop where skapad_at >= now() - interval '30 days'
  )
  select steg,
    count(*) filter (where t >= date_trunc('day', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'),
    count(*) filter (where t >= now() - interval '7 days'),
    count(*)
  from h group by steg;
$$;

-- Vilka yrkes-, ort-, Lär dig- och Framtidsfokus-sidor ger flest besök (30 dagar)
create or replace function public.tratt_toppsidor()
returns table (handelse text, kalla text, antal bigint)
language sql stable security invoker set search_path = public as $$
  select handelse, kalla, count(*) from tratt_handelser
  where skapad_at >= now() - interval '30 days' and handelse in ('sida_yrke', 'sida_lar', 'sida_ort', 'sida_framtid') and kalla is not null
  group by handelse, kalla order by count(*) desc limit 15;
$$;

revoke all on function public.tratt_summering() from public, anon, authenticated;
revoke all on function public.tratt_toppsidor() from public, anon, authenticated;
grant execute on function public.tratt_summering() to service_role;
grant execute on function public.tratt_toppsidor() to service_role;
grant select, insert on public.tratt_handelser to service_role;
grant usage, select on sequence public.tratt_handelser_id_seq to service_role;
