-- Bevakning av nya jobb (CVmatchen Plus). Ett mejl per dag och bevakning när
-- det kommit nya annonser. Bara servern (service_role) läser och skriver.
create table if not exists public.jobb_bevakning (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sokord text not null check (char_length(sokord) between 2 and 80),
  ort text check (ort is null or ort ~ '^[a-z-]{2,40}$'),  -- null = hela Sverige, 'skane' = länet, annars kommunens slug
  aktiv boolean not null default true,
  senast_kontroll timestamptz not null default now(),
  senast_mejl timestamptz,
  avsluta_token uuid not null default gen_random_uuid() unique,
  skapad_at timestamptz not null default now()
);
create index if not exists jobb_bevakning_user on public.jobb_bevakning (user_id);
create index if not exists jobb_bevakning_kontroll on public.jobb_bevakning (senast_kontroll) where aktiv;
alter table public.jobb_bevakning enable row level security;
revoke all on public.jobb_bevakning from anon, authenticated;
grant select, insert, update, delete on public.jobb_bevakning to service_role;
