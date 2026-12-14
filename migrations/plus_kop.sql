-- ============================================================
-- CVmatchen Plus — köp via Stripe
--
-- plus_kop: en rad per betalt köp (Stripe Checkout-session).
-- stripe_session är unik → samma köp kan aldrig ge Plus två gånger,
-- oavsett om det registreras via webhook eller via "bekräfta" när
-- köparen kommer tillbaka. Raden sparas som räkenskapsunderlag även
-- om kontot raderas (user_id blir null). Inga kortuppgifter sparas.
--
-- plus_registrera_kop(): registrerar köpet och förlänger plus_till
-- med 3 månader från det som är senast av nu och nuvarande plus_till.
-- Bara service_role (api/betala.js) får köra den.
-- ============================================================

create table if not exists public.plus_kop (
  id              bigint generated always as identity primary key,
  stripe_session  text not null unique check (length(stripe_session) between 10 and 200),
  user_id         uuid references auth.users(id) on delete set null,
  belopp_ore      integer not null check (belopp_ore >= 0),
  valuta          text not null default 'sek' check (length(valuta) = 3),
  manader         smallint not null default 3 check (manader between 1 and 12),
  plus_till       timestamptz,
  skapad_at       timestamptz not null default now()
);
create index if not exists plus_kop_user_idx on public.plus_kop (user_id);
create index if not exists plus_kop_tid_idx on public.plus_kop (skapad_at);
alter table public.plus_kop enable row level security;
revoke all on public.plus_kop from anon, authenticated;
grant select, insert on public.plus_kop to service_role;

create or replace function public.plus_registrera_kop(p_session text, p_user uuid, p_belopp integer, p_valuta text default 'sek', p_manader smallint default 3)
returns table (ny boolean, plus_till timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_id bigint;
  v_till timestamptz;
begin
  insert into plus_kop (stripe_session, user_id, belopp_ore, valuta, manader)
  values (p_session, p_user, p_belopp, lower(p_valuta), p_manader)
  on conflict (stripe_session) do nothing
  returning id into v_id;

  if v_id is null then
    -- Redan registrerat: svara med nuvarande slutdatum
    select k.plus_till into v_till from plus_konton k where k.user_id = p_user;
    return query select false, v_till;
    return;
  end if;

  insert into plus_konton as k (user_id, plus_till, kalla)
  values (p_user, now() + make_interval(months => p_manader), 'kop')
  on conflict (user_id) do update
    set plus_till = greatest(now(), k.plus_till) + make_interval(months => p_manader),
        kalla = 'kop', andrad_at = now()
  returning k.plus_till into v_till;

  update plus_kop set plus_till = v_till where id = v_id;
  return query select true, v_till;
end;
$$;
revoke all on function public.plus_registrera_kop(text, uuid, integer, text, smallint) from public, anon, authenticated;
grant execute on function public.plus_registrera_kop(text, uuid, integer, text, smallint) to service_role;
