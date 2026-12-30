-- HouseHour Phase 1 Foundation Migration
-- Scope ONLY:
--   1. Restricted pilot enquiry store (server-only writes & private admin retrieval)
--   2. Outlets and outlet memberships with strict Row-Level Security (RLS)
--   3. Atomic, idempotent owner outlet creation RPC
--
-- Deliberately excluded from Phase 1:
--   campaigns, reward ledgers, reservations, QR tokens, redemptions, schedules, messaging.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.pilot_enquiries (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique check (char_length(trim(idempotency_key)) between 8 and 128),
  cafe_name text not null check (char_length(trim(cafe_name)) between 2 and 120),
  contact_method text not null check (char_length(trim(contact_method)) between 5 and 160),
  contact_normalized text not null check (char_length(trim(contact_normalized)) between 5 and 160),
  plan text not null check (plan in ('automate', 'studio', 'campaign_partner', 'help_me_choose')),
  quiet_period text check (quiet_period is null or char_length(quiet_period) <= 200),
  environment text not null default 'local' check (environment in ('local', 'test', 'preview', 'production')),
  is_synthetic boolean not null default false,
  status text not null default 'received' check (status in ('received', 'reviewed', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists pilot_enquiries_contact_created_idx
  on public.pilot_enquiries (contact_normalized, created_at desc);

create table if not exists public.outlets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  location text not null check (char_length(trim(location)) between 2 and 160),
  timezone text not null default 'Asia/Kolkata' check (char_length(trim(timezone)) between 3 and 80),
  quiet_period text check (quiet_period is null or char_length(quiet_period) <= 200),
  creation_key text not null unique check (char_length(trim(creation_key)) between 8 and 128),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outlet_members (
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (outlet_id, user_id)
);

create index if not exists outlet_members_user_id_idx
  on public.outlet_members (user_id);

-- ---------------------------------------------------------------------------
-- 2. Updated-at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists outlets_set_updated_at on public.outlets;
create trigger outlets_set_updated_at
  before update on public.outlets
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Security-definer membership helpers (avoids recursive RLS policies)
-- ---------------------------------------------------------------------------

create or replace function public.is_outlet_member(p_outlet_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.outlet_members m
    where m.outlet_id = p_outlet_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_outlet_owner(p_outlet_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.outlet_members m
    where m.outlet_id = p_outlet_id
      and m.user_id = auth.uid()
      and m.role = 'owner'
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. Atomic, idempotent owner outlet setup RPC
-- ---------------------------------------------------------------------------

create or replace function public.create_outlet_for_owner(
  p_name text,
  p_location text,
  p_timezone text default 'Asia/Kolkata',
  p_quiet_period text default null,
  p_creation_key text default null
)
returns public.outlets
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_location text := trim(coalesce(p_location, ''));
  v_timezone text := trim(coalesce(nullif(p_timezone, ''), 'Asia/Kolkata'));
  v_quiet text := nullif(trim(coalesce(p_quiet_period, '')), '');
  v_key text := trim(coalesce(p_creation_key, ''));
  v_existing public.outlets;
  v_created public.outlets;
begin
  if v_user_id is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'invalid_outlet_name' using errcode = '22023';
  end if;

  if char_length(v_location) < 2 or char_length(v_location) > 160 then
    raise exception 'invalid_outlet_location' using errcode = '22023';
  end if;

  if char_length(v_timezone) < 3 or char_length(v_timezone) > 80 then
    raise exception 'invalid_outlet_timezone' using errcode = '22023';
  end if;

  if v_quiet is not null and char_length(v_quiet) > 200 then
    raise exception 'invalid_quiet_period' using errcode = '22023';
  end if;

  if char_length(v_key) < 8 or char_length(v_key) > 128 then
    raise exception 'invalid_creation_key' using errcode = '22023';
  end if;

  -- Idempotency check: if this key was already submitted, return only to the same owner.
  select * into v_existing
  from public.outlets
  where creation_key = v_key;

  if found then
    if v_existing.created_by = v_user_id and exists (
      select 1 from public.outlet_members
      where outlet_id = v_existing.id and user_id = v_user_id and role = 'owner'
    ) then
      return v_existing;
    end if;
    raise exception 'creation_key_conflict' using errcode = '42501';
  end if;

  -- Serialize concurrent first-time setup attempts per user to avoid duplicates.
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  select o.* into v_existing
  from public.outlets o
  join public.outlet_members m on m.outlet_id = o.id
  where m.user_id = v_user_id and m.role = 'owner'
  order by o.created_at asc
  limit 1;

  if found then
    return v_existing;
  end if;

  insert into public.outlets (name, location, timezone, quiet_period, creation_key, created_by)
  values (v_name, v_location, v_timezone, v_quiet, v_key, v_user_id)
  returning * into v_created;

  insert into public.outlet_members (outlet_id, user_id, role)
  values (v_created.id, v_user_id, 'owner');

  return v_created;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Row-Level Security & Least-Privilege Grants
-- ---------------------------------------------------------------------------

alter table public.pilot_enquiries enable row level security;
alter table public.outlets enable row level security;
alter table public.outlet_members enable row level security;

-- Lock down all tables by default.
revoke all on table public.pilot_enquiries from public, anon, authenticated;
revoke all on table public.outlets from public, anon, authenticated;
revoke all on table public.outlet_members from public, anon, authenticated;

-- Authenticated users may only read/update outlets subject to RLS and safe columns.
grant select on table public.outlets to authenticated;
grant update (name, location, timezone, quiet_period) on table public.outlets to authenticated;

-- Authenticated users may only read memberships subject to RLS; mutations are admin/RPC only.
grant select on table public.outlet_members to authenticated;

-- Lock down helper & RPC execution grants.
revoke all on function public.is_outlet_member(uuid) from public, anon;
revoke all on function public.is_outlet_owner(uuid) from public, anon;
revoke all on function public.create_outlet_for_owner(text, text, text, text, text) from public, anon;

grant execute on function public.is_outlet_member(uuid) to authenticated;
grant execute on function public.is_outlet_owner(uuid) to authenticated;
grant execute on function public.create_outlet_for_owner(text, text, text, text, text) to authenticated;

-- Grant full access to service_role when present (Supabase runtime & isolated test harness).
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema public to service_role;
    grant all on table public.pilot_enquiries to service_role;
    grant all on table public.outlets to service_role;
    grant all on table public.outlet_members to service_role;
    grant execute on all functions in schema public to service_role;
  end if;
end $$;

-- pilot_enquiries: intentionally NO policies for anon or authenticated.
-- Only service_role (server API route & private retrieval script) may access it.

-- outlets policies
drop policy if exists outlets_select_member on public.outlets;
create policy outlets_select_member
  on public.outlets
  for select
  to authenticated
  using (public.is_outlet_member(id));

drop policy if exists outlets_update_owner on public.outlets;
create policy outlets_update_owner
  on public.outlets
  for update
  to authenticated
  using (public.is_outlet_owner(id))
  with check (public.is_outlet_owner(id));

-- outlet_members policies
drop policy if exists outlet_members_select_self_or_owner on public.outlet_members;
create policy outlet_members_select_self_or_owner
  on public.outlet_members
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_outlet_owner(outlet_id));
