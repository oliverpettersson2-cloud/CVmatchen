-- ============================================================
-- CVmatchen Plus — vem har Plus, och hur mycket AI som används
--
-- plus_konton: en rad per konto med Plus. plus_till = sista dag
-- Plus gäller. kalla = hur det kom till ('manuell' nu, 'kop' när
-- betalningen finns). Ingen förnyelse: ett köp förlänger plus_till.
--
-- plus_ai_logg: en rad per AI-anrop i en Plus-funktion. Används för
-- dagstaket och för att mäta AI-kostnaden per konto (fas 1).
-- Inget innehåll sparas — bara vem, vad och när.
--
-- RLS på utan policyer: bara backend (api/plus.js) läser och skriver.
-- Raderas med kontot. Idempotent.
-- ============================================================

create table if not exists public.plus_konton (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plus_till  timestamptz not null,
  kalla      text not null default 'manuell' check (kalla in ('manuell','kop')),
  skapad_at  timestamptz not null default now(),
  andrad_at  timestamptz not null default now()
);
alter table public.plus_konton enable row level security;

create table if not exists public.plus_ai_logg (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  funktion   text not null check (funktion in ('brev','bevakning','cv')),
  skapad_at  timestamptz not null default now()
);
create index if not exists plus_ai_logg_user_tid_idx on public.plus_ai_logg (user_id, skapad_at);
alter table public.plus_ai_logg enable row level security;

-- Ge ett konto Plus manuellt (t.ex. testare):
-- insert into plus_konton (user_id, plus_till)
--   select id, now() + interval '3 months' from auth.users where email = '...'
-- on conflict (user_id) do update set plus_till = excluded.plus_till, andrad_at = now();
