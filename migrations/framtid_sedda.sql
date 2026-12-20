-- Framtidsfokus: vilka avsnitt en inloggad användare har sett klart.
-- Skrivs och läses bara av api/framtid.js (service role). Raderas med kontot.
create table if not exists public.framtid_sedda (
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{1,80}$'),
  sedd_at timestamptz not null default now(),
  primary key (user_id, slug)
);
alter table public.framtid_sedda enable row level security;
revoke all on public.framtid_sedda from anon, authenticated;
