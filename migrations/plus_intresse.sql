-- ============================================================
-- CVmatchen Plus — intressemätning (privatspåret, fas 0)
--
-- En rad per händelse: erbjudandet visades, någon klickade, eller
-- någon anmälde intresse (med valfri e-post). pris = den prisvariant
-- besökaren fick se (99 eller 149 kr för 3 månader).
--
-- E-post sparas bara när personen själv skriver in den, och används
-- för ett enda mejl när Plus öppnar. Raderas med kontot (user_id) eller
-- på begäran (epost).
--
-- RLS påslaget utan policyer: endast backend läser och skriver.
-- Idempotent.
-- ============================================================

create table if not exists public.plus_intresse (
  id          bigint generated always as identity primary key,
  user_id     uuid,
  besok_id    text not null check (length(besok_id) between 8 and 40),  -- slumpat per webbläsare
  funktion    text not null check (funktion in ('hej','brev','bevakning')),
  steg        text not null check (steg in ('visad','klick','anmalan')),
  pris        smallint not null check (pris in (99,149)),
  epost       text check (epost is null or (length(epost) <= 160 and epost like '%@%')),
  skapad_at   timestamptz not null default now()
);
create index if not exists plus_intresse_tid_idx on public.plus_intresse (skapad_at);
create index if not exists plus_intresse_user_idx on public.plus_intresse (user_id);
alter table public.plus_intresse enable row level security;

-- Resultat:
-- select pris, funktion,
--        count(distinct besok_id) filter (where steg='visad')   as sett,
--        count(distinct besok_id) filter (where steg='klick')   as klickat,
--        count(distinct besok_id) filter (where steg='anmalan') as anmalt
-- from plus_intresse group by 1,2 order by 1,2;
