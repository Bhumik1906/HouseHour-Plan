-- HouseHour Phase 2 Budget & Offer Migration (additive over Phase 1)
-- Scope ONLY:
--   1. Controlled server-assigned outlet package eligibility (`entitled_plan`)
--   2. One authoritative funding period / budget per outlet & non-overlapping 30-day window
--   3. One recurring campaign per outlet with draft & immutable approved versions
--   4. Historical commitments table (empty for fresh outlets; enforces budget floor)
--   5. Concise change history with actor and trusted server timestamp
--   6. Atomic owner-only RPCs & strict RLS (staff sees approved operational terms only)
--
-- Deliberately excluded from Phase 2:
--   live QR generation, guest claims, saved passes, scanning, customer redemptions,
--   scheduled reports, outbound messaging, payment processing.

-- ---------------------------------------------------------------------------
-- 1. Controlled outlet package eligibility (NOT writable by owners)
-- ---------------------------------------------------------------------------

alter table public.outlets
  add column if not exists entitled_plan text not null default 'unconfirmed'
  check (entitled_plan in ('unconfirmed', 'automate', 'studio', 'campaign_partner'));

-- Ensure authenticated users still can ONLY update safe outlet profile columns.
revoke update on table public.outlets from authenticated;
grant update (name, location, timezone, quiet_period) on table public.outlets to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Authoritative funding periods (one budget per outlet & non-overlapping window)
-- ---------------------------------------------------------------------------

create table if not exists public.funding_periods (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  timezone text not null default 'Asia/Kolkata' check (timezone = 'Asia/Kolkata'),
  budget_cap_paise bigint not null check (budget_cap_paise >= 0),
  spent_paise bigint not null default 0 check (spent_paise >= 0),
  reserved_paise bigint not null default 0 check (reserved_paise >= 0),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint funding_period_30_days check (end_date = start_date + 29),
  constraint funding_period_not_overspent check (budget_cap_paise >= spent_paise + reserved_paise)
);

create index if not exists funding_periods_outlet_idx
  on public.funding_periods (outlet_id, start_date desc);

-- Prevent overlapping funded periods for the same outlet (works without btree_gist).
create or replace function public.prevent_overlapping_funding_period()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.funding_periods fp
    where fp.outlet_id = new.outlet_id
      and fp.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and daterange(fp.start_date, fp.end_date, '[]') && daterange(new.start_date, new.end_date, '[]')
  ) then
    raise exception 'overlapping_funding_period' using errcode = '23P01';
  end if;
  return new;
end;
$$;

drop trigger if exists funding_periods_no_overlap on public.funding_periods;
create trigger funding_periods_no_overlap
  before insert or update of outlet_id, start_date, end_date on public.funding_periods
  for each row
  execute function public.prevent_overlapping_funding_period();

drop trigger if exists funding_periods_set_updated_at on public.funding_periods;
create trigger funding_periods_set_updated_at
  before update on public.funding_periods
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Campaigns (one recurring campaign per outlet for this pilot)
-- ---------------------------------------------------------------------------

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null unique references public.outlets (id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'approved', 'paused', 'exhausted', 'closed')),
  funding_period_id uuid references public.funding_periods (id) on delete restrict,
  active_version_id uuid,
  draft_version_id uuid,
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists campaigns_set_updated_at on public.campaigns;
create trigger campaigns_set_updated_at
  before update on public.campaigns
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Campaign versions (editable draft + immutable approved snapshots)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_versions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  funding_period_id uuid references public.funding_periods (id) on delete restrict,
  version_number integer not null check (version_number >= 1),
  revision integer not null default 1 check (revision >= 1),
  is_draft boolean not null default true,
  state text not null default 'draft' check (state in ('draft', 'approved', 'superseded')),

  -- Operational offer terms (visible to outlet staff ONLY once approved)
  name text not null check (char_length(trim(name)) between 1 and 120),
  qualifying_purchase text not null check (char_length(trim(qualifying_purchase)) between 1 and 200),
  reward_item text not null check (char_length(trim(reward_item)) between 1 and 160),
  guest_terms text not null default '' check (char_length(guest_terms) <= 600),
  period_start_date date not null,
  period_end_date date not null,
  weekday integer not null default 3 check (weekday between 0 and 6),
  start_time_local text not null default '14:00' check (start_time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time_local text not null default '17:00' check (end_time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  timezone text not null default 'Asia/Kolkata' check (timezone = 'Asia/Kolkata'),
  active_dates jsonb not null default '[]'::jsonb,
  comparison_dates jsonb not null default '[]'::jsonb,

  -- Private financial assumptions & snapshot (owner-only; NEVER exposed to staff or editor brief)
  selected_package text not null default 'automate' check (selected_package in ('automate', 'studio', 'campaign_partner')),
  package_fee_paise bigint not null default 0 check (package_fee_paise >= 0),
  reward_cost_paise bigint check (reward_cost_paise is null or reward_cost_paise > 0),
  budget_cap_paise bigint check (budget_cap_paise is null or budget_cap_paise >= 0),
  expected_redemptions integer check (expected_redemptions is null or expected_redemptions >= 0),
  contribution_paise bigint check (contribution_paise is null or contribution_paise > 0),
  staff_expense_paise bigint check (staff_expense_paise is null or staff_expense_paise >= 0),
  extra_expense_paise bigint check (extra_expense_paise is null or extra_expense_paise >= 0),
  replaced_editing_spend_paise bigint check (replaced_editing_spend_paise is null or replaced_editing_spend_paise >= 0),
  projected_reward_cost_paise bigint,
  projected_total_paise bigint,
  additional_orders_needed integer,
  economic_warning_acknowledged boolean not null default false,
  economic_warning_acknowledged_at timestamptz,

  -- Approval audit
  approved_by uuid references auth.users (id) on delete restrict,
  approved_at timestamptz,
  approval_idempotency_key text unique,
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campaign_version_period_30_days check (period_end_date = period_start_date + 29)
);

create unique index if not exists campaign_versions_one_draft_per_campaign
  on public.campaign_versions (campaign_id)
  where is_draft = true;

create unique index if not exists campaign_versions_number_per_campaign
  on public.campaign_versions (campaign_id, version_number);

drop trigger if exists campaign_versions_set_updated_at on public.campaign_versions;
create trigger campaign_versions_set_updated_at
  before update on public.campaign_versions
  for each row
  execute function public.set_updated_at();

-- Add foreign keys from campaigns back to campaign_versions (idempotently).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campaigns_active_version_fk') then
    alter table public.campaigns
      add constraint campaigns_active_version_fk
      foreign key (active_version_id) references public.campaign_versions (id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'campaigns_draft_version_fk') then
    alter table public.campaigns
      add constraint campaigns_draft_version_fk
      foreign key (draft_version_id) references public.campaign_versions (id) on delete restrict;
  end if;
end $$;

-- Enforce immutability on approved/superseded versions at the database layer.
create or replace function public.protect_approved_campaign_version()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.state in ('approved', 'superseded') then
    -- Only allow transitioning approved -> superseded when a newer version is approved.
    if old.state = 'approved'
       and new.state = 'superseded'
       and new.name = old.name
       and new.qualifying_purchase = old.qualifying_purchase
       and new.reward_item = old.reward_item
       and new.guest_terms = old.guest_terms
       and new.period_start_date = old.period_start_date
       and new.period_end_date = old.period_end_date
       and new.start_time_local = old.start_time_local
       and new.end_time_local = old.end_time_local
       and new.active_dates = old.active_dates
       and new.comparison_dates = old.comparison_dates
       and new.reward_cost_paise is not distinct from old.reward_cost_paise
       and new.budget_cap_paise is not distinct from old.budget_cap_paise
       and new.approved_at is not distinct from old.approved_at
    then
      return new;
    end if;
    raise exception 'approved_version_is_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists campaign_versions_protect_approved on public.campaign_versions;
create trigger campaign_versions_protect_approved
  before update on public.campaign_versions
  for each row
  execute function public.protect_approved_campaign_version();

-- ---------------------------------------------------------------------------
-- 5. Historical commitments (empty on fresh outlets; tests & future phases)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_commitments (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  funding_period_id uuid not null references public.funding_periods (id) on delete restrict,
  version_id uuid not null references public.campaign_versions (id) on delete restrict,
  return_date date not null,
  reward_cost_paise bigint not null check (reward_cost_paise > 0),
  status text not null check (status in ('reserved', 'spent', 'released')),
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists campaign_commitments_period_idx
  on public.campaign_commitments (funding_period_id, status);

drop trigger if exists campaign_commitments_set_updated_at on public.campaign_commitments;
create trigger campaign_commitments_set_updated_at
  before update on public.campaign_commitments
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Concise history of changes
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_history (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  version_id uuid references public.campaign_versions (id) on delete set null,
  action text not null check (
    action in ('draft_saved', 'approved', 'paused', 'resumed', 'cap_updated', 'brief_copied')
  ),
  actor_id uuid not null references auth.users (id) on delete restrict,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists campaign_history_campaign_idx
  on public.campaign_history (campaign_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 7. Atomic, Owner-only RPCs
-- ---------------------------------------------------------------------------

-- Helper: return current calendar date in Asia/Kolkata from trusted server clock.
create or replace function public.ist_today()
returns date
language sql
stable
set search_path = public
as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- Save/update editable draft with optimistic locking. Never mutates an approved version.
create or replace function public.save_campaign_draft(
  p_outlet_id uuid,
  p_expected_revision integer,
  p_payload jsonb
)
returns public.campaign_versions
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_campaign public.campaigns;
  v_draft public.campaign_versions;
  v_next_version integer;
  v_start date := (p_payload->>'periodStartDate')::date;
  v_end date := (p_payload->>'periodEndDate')::date;
  v_pkg text := coalesce(nullif(p_payload->>'selectedPackage', ''), 'automate');
  v_fee bigint := case v_pkg
    when 'automate' then 149900
    when 'studio' then 250000
    when 'campaign_partner' then 399900
    else 149900
  end;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  if v_end <> v_start + 29 then
    raise exception 'invalid_funding_period_length' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_outlet_id::text, 2));

  select * into v_campaign
  from public.campaigns
  where outlet_id = p_outlet_id
  for update;

  if not found then
    insert into public.campaigns (outlet_id, status, created_by)
    values (p_outlet_id, 'draft', v_user_id)
    returning * into v_campaign;
  end if;

  select * into v_draft
  from public.campaign_versions
  where campaign_id = v_campaign.id and is_draft = true
  for update;

  if found then
    if p_expected_revision is not null and v_draft.revision <> p_expected_revision then
      raise exception 'stale_draft_revision' using errcode = '40001';
    end if;

    update public.campaign_versions
    set
      revision = v_draft.revision + 1,
      name = trim(coalesce(p_payload->>'name', v_draft.name)),
      qualifying_purchase = trim(coalesce(p_payload->>'qualifyingPurchase', v_draft.qualifying_purchase)),
      reward_item = trim(coalesce(p_payload->>'rewardItem', v_draft.reward_item)),
      guest_terms = trim(coalesce(p_payload->>'guestTerms', '')),
      period_start_date = v_start,
      period_end_date = v_end,
      weekday = coalesce((p_payload->>'weekday')::integer, 3),
      start_time_local = coalesce(nullif(p_payload->>'startTimeLocal', ''), '14:00'),
      end_time_local = coalesce(nullif(p_payload->>'endTimeLocal', ''), '17:00'),
      active_dates = coalesce(p_payload->'activeDates', '[]'::jsonb),
      comparison_dates = coalesce(p_payload->'comparisonDates', '[]'::jsonb),
      selected_package = v_pkg,
      package_fee_paise = v_fee,
      reward_cost_paise = nullif(p_payload->>'rewardCostPaise', '')::bigint,
      budget_cap_paise = nullif(p_payload->>'budgetCapPaise', '')::bigint,
      expected_redemptions = nullif(p_payload->>'expectedRedemptions', '')::integer,
      contribution_paise = nullif(p_payload->>'contributionPaise', '')::bigint,
      staff_expense_paise = nullif(p_payload->>'staffExpensePaise', '')::bigint,
      extra_expense_paise = nullif(p_payload->>'extraExpensePaise', '')::bigint,
      replaced_editing_spend_paise = nullif(p_payload->>'replacedEditingSpendPaise', '')::bigint,
      projected_reward_cost_paise = nullif(p_payload->>'projectedRewardCostPaise', '')::bigint,
      projected_total_paise = nullif(p_payload->>'projectedTotalPaise', '')::bigint,
      additional_orders_needed = nullif(p_payload->>'additionalOrdersNeeded', '')::integer,
      economic_warning_acknowledged = coalesce((p_payload->>'economicWarningAcknowledged')::boolean, false),
      economic_warning_acknowledged_at = case
        when coalesce((p_payload->>'economicWarningAcknowledged')::boolean, false) then now()
        else null
      end
    where id = v_draft.id
    returning * into v_draft;
  else
    select coalesce(max(version_number), 0) + 1 into v_next_version
    from public.campaign_versions
    where campaign_id = v_campaign.id;

    insert into public.campaign_versions (
      campaign_id, outlet_id, version_number, revision, is_draft, state,
      name, qualifying_purchase, reward_item, guest_terms,
      period_start_date, period_end_date, weekday, start_time_local, end_time_local,
      active_dates, comparison_dates,
      selected_package, package_fee_paise, reward_cost_paise, budget_cap_paise,
      expected_redemptions, contribution_paise, staff_expense_paise, extra_expense_paise,
      replaced_editing_spend_paise, projected_reward_cost_paise, projected_total_paise,
      additional_orders_needed, economic_warning_acknowledged, economic_warning_acknowledged_at,
      created_by
    ) values (
      v_campaign.id, p_outlet_id, v_next_version, 1, true, 'draft',
      trim(coalesce(p_payload->>'name', 'Wednesday Return Offer')),
      trim(coalesce(p_payload->>'qualifyingPurchase', 'Buy 2 cold coffees')),
      trim(coalesce(p_payload->>'rewardItem', '1 mini brownie')),
      trim(coalesce(p_payload->>'guestTerms', '')),
      v_start, v_end,
      coalesce((p_payload->>'weekday')::integer, 3),
      coalesce(nullif(p_payload->>'startTimeLocal', ''), '14:00'),
      coalesce(nullif(p_payload->>'endTimeLocal', ''), '17:00'),
      coalesce(p_payload->'activeDates', '[]'::jsonb),
      coalesce(p_payload->'comparisonDates', '[]'::jsonb),
      v_pkg, v_fee,
      nullif(p_payload->>'rewardCostPaise', '')::bigint,
      nullif(p_payload->>'budgetCapPaise', '')::bigint,
      nullif(p_payload->>'expectedRedemptions', '')::integer,
      nullif(p_payload->>'contributionPaise', '')::bigint,
      nullif(p_payload->>'staffExpensePaise', '')::bigint,
      nullif(p_payload->>'extraExpensePaise', '')::bigint,
      nullif(p_payload->>'replacedEditingSpendPaise', '')::bigint,
      nullif(p_payload->>'projectedRewardCostPaise', '')::bigint,
      nullif(p_payload->>'projectedTotalPaise', '')::bigint,
      nullif(p_payload->>'additionalOrdersNeeded', '')::integer,
      coalesce((p_payload->>'economicWarningAcknowledged')::boolean, false),
      case when coalesce((p_payload->>'economicWarningAcknowledged')::boolean, false) then now() else null end,
      v_user_id
    )
    returning * into v_draft;

    update public.campaigns
    set draft_version_id = v_draft.id
    where id = v_campaign.id;
  end if;

  insert into public.campaign_history (campaign_id, outlet_id, version_id, action, actor_id, note)
  values (v_campaign.id, p_outlet_id, v_draft.id, 'draft_saved', v_user_id, 'Draft saved (v' || v_draft.version_number || ' rev ' || v_draft.revision || ').');

  return v_draft;
end;
$$;

-- Atomic owner-only approval with idempotency, package gating, cap floor & commitment protection.
create or replace function public.approve_campaign_draft(
  p_outlet_id uuid,
  p_expected_revision integer,
  p_idempotency_key text,
  p_reference_date date default null
)
returns public.campaign_versions
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_outlet public.outlets;
  v_campaign public.campaigns;
  v_draft public.campaign_versions;
  v_existing_approved public.campaign_versions;
  v_period public.funding_periods;
  v_today date := coalesce(p_reference_date, public.ist_today());
  v_future_count integer;
  v_committed bigint;
  v_remaining_budget bigint;
  v_removed_committed date;
  v_new_projected bigint;
  v_fee bigint;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  if p_idempotency_key is null or char_length(trim(p_idempotency_key)) < 8 then
    raise exception 'invalid_idempotency_key' using errcode = '22023';
  end if;

  -- Idempotency check: repeated click / retry returns the exact same approved version.
  select * into v_existing_approved
  from public.campaign_versions
  where approval_idempotency_key = trim(p_idempotency_key)
    and outlet_id = p_outlet_id;
  if found then
    return v_existing_approved;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_outlet_id::text, 2));

  select * into v_outlet from public.outlets where id = p_outlet_id for share;
  if not found then
    raise exception 'outlet_not_found' using errcode = 'P0002';
  end if;

  -- Resolve authoritative package eligibility on the server.
  if v_outlet.entitled_plan = 'unconfirmed' then
    raise exception 'package_confirmation_needed' using errcode = '42501';
  end if;
  if v_outlet.entitled_plan = 'studio' then
    raise exception 'studio_cannot_approve_automation' using errcode = '42501';
  end if;

  select * into v_campaign
  from public.campaigns
  where outlet_id = p_outlet_id
  for update;
  if not found then
    raise exception 'campaign_not_found' using errcode = 'P0002';
  end if;

  select * into v_draft
  from public.campaign_versions
  where campaign_id = v_campaign.id and is_draft = true
  for update;
  if not found then
    raise exception 'no_draft_to_approve' using errcode = 'P0002';
  end if;

  if p_expected_revision is not null and v_draft.revision <> p_expected_revision then
    raise exception 'stale_draft_revision' using errcode = '40001';
  end if;

  -- Required financial fields (no silent coercion to zero).
  if v_draft.reward_cost_paise is null or v_draft.reward_cost_paise <= 0 then
    raise exception 'invalid_reward_cost' using errcode = '22023';
  end if;
  if v_draft.budget_cap_paise is null or v_draft.budget_cap_paise < 0 then
    raise exception 'invalid_budget_cap' using errcode = '22023';
  end if;
  if v_draft.expected_redemptions is null or v_draft.expected_redemptions < 0 then
    raise exception 'invalid_expected_redemptions' using errcode = '22023';
  end if;
  if v_draft.contribution_paise is null or v_draft.contribution_paise <= 0 then
    raise exception 'invalid_contribution' using errcode = '22023';
  end if;
  if v_draft.staff_expense_paise is null or v_draft.staff_expense_paise < 0 then
    raise exception 'invalid_staff_expense' using errcode = '22023';
  end if;
  if v_draft.start_time_local >= v_draft.end_time_local then
    raise exception 'invalid_time_window' using errcode = '22023';
  end if;

  -- Ensure at least one strictly future active return date remains in the funded period.
  select count(*) into v_future_count
  from jsonb_array_elements_text(v_draft.active_dates) as d(val)
  where (d.val)::date > v_today
    and (d.val)::date between v_draft.period_start_date and v_draft.period_end_date;

  if v_future_count = 0 then
    raise exception 'no_future_return_date' using errcode = '22023';
  end if;

  -- Upsert or validate authoritative funding period (one budget per outlet/period).
  if v_campaign.funding_period_id is not null then
    select * into v_period
    from public.funding_periods
    where id = v_campaign.funding_period_id
    for update;
  else
    select * into v_period
    from public.funding_periods
    where outlet_id = p_outlet_id
      and start_date = v_draft.period_start_date
      and end_date = v_draft.period_end_date
    for update;
  end if;

  if found then
    v_committed := v_period.spent_paise + v_period.reserved_paise;
    if v_draft.budget_cap_paise < v_committed then
      raise exception 'cap_below_commitments' using errcode = '22023';
    end if;

    -- Prevent retroactive removal of any date with active reserved/spent commitments.
    select c.return_date into v_removed_committed
    from public.campaign_commitments c
    where c.funding_period_id = v_period.id
      and c.status in ('reserved', 'spent')
      and not exists (
        select 1 from jsonb_array_elements_text(v_draft.active_dates) as d(val)
        where (d.val)::date = c.return_date
      )
    limit 1;

    if v_removed_committed is not null then
      raise exception 'cannot_remove_committed_date' using errcode = '22023';
    end if;

    update public.funding_periods
    set budget_cap_paise = v_draft.budget_cap_paise
    where id = v_period.id
    returning * into v_period;
  else
    v_committed := 0;
    insert into public.funding_periods (
      outlet_id, start_date, end_date, timezone, budget_cap_paise, spent_paise, reserved_paise, created_by
    ) values (
      p_outlet_id, v_draft.period_start_date, v_draft.period_end_date, 'Asia/Kolkata',
      v_draft.budget_cap_paise, 0, 0, v_user_id
    )
    returning * into v_period;
  end if;

  -- Check forecast fits available reward budget (cap - spent - reserved).
  v_remaining_budget := v_period.budget_cap_paise - v_committed;
  v_new_projected := v_draft.expected_redemptions::bigint * v_draft.reward_cost_paise;
  if v_new_projected > v_remaining_budget then
    raise exception 'unfunded_forecast' using errcode = '22023';
  end if;

  -- Derive package fee from server-verified entitled plan (never trust client fee).
  v_fee := case v_outlet.entitled_plan
    when 'automate' then 149900
    when 'campaign_partner' then 399900
    else 149900
  end;

  -- Supersede previous active version (preserving its snapshot immutably).
  if v_campaign.active_version_id is not null then
    update public.campaign_versions
    set state = 'superseded'
    where id = v_campaign.active_version_id
      and state = 'approved';
  end if;

  -- Freeze draft as immutable approved version.
  update public.campaign_versions
  set
    is_draft = false,
    state = 'approved',
    funding_period_id = v_period.id,
    selected_package = v_outlet.entitled_plan,
    package_fee_paise = v_fee,
    approved_by = v_user_id,
    approved_at = now(),
    approval_idempotency_key = trim(p_idempotency_key)
  where id = v_draft.id
  returning * into v_draft;

  -- Never silently resume a paused campaign on replacement approval.
  update public.campaigns
  set
    funding_period_id = v_period.id,
    active_version_id = v_draft.id,
    draft_version_id = null,
    status = case
      when v_campaign.status = 'paused' then 'paused'
      else 'approved'
    end
  where id = v_campaign.id;

  insert into public.campaign_history (campaign_id, outlet_id, version_id, action, actor_id, note)
  values (
    v_campaign.id, p_outlet_id, v_draft.id, 'approved', v_user_id,
    'Approved v' || v_draft.version_number || ' (' || v_outlet.entitled_plan || '). Issuance stays paused if campaign was paused.'
  );

  return v_draft;
end;
$$;

-- Pause disables new issuance immediately while retaining commitments & approved terms.
create or replace function public.pause_campaign(p_outlet_id uuid)
returns public.campaigns
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_campaign public.campaigns;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  update public.campaigns
  set status = 'paused'
  where outlet_id = p_outlet_id
    and status in ('approved', 'draft')
  returning * into v_campaign;

  if not found then
    raise exception 'campaign_cannot_pause' using errcode = '22023';
  end if;

  insert into public.campaign_history (campaign_id, outlet_id, version_id, action, actor_id, note)
  values (v_campaign.id, p_outlet_id, v_campaign.active_version_id, 'paused', v_user_id, 'Campaign paused; unpublished assets flagged for review.');

  return v_campaign;
end;
$$;

-- Resume requires owner auth, approved version, future active date, valid package & remaining funds.
create or replace function public.resume_campaign(
  p_outlet_id uuid,
  p_reference_date date default null
)
returns public.campaigns
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_outlet public.outlets;
  v_campaign public.campaigns;
  v_version public.campaign_versions;
  v_period public.funding_periods;
  v_today date := coalesce(p_reference_date, public.ist_today());
  v_future_count integer;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  select * into v_outlet from public.outlets where id = p_outlet_id for share;
  if v_outlet.entitled_plan not in ('automate', 'campaign_partner') then
    raise exception 'package_not_eligible' using errcode = '42501';
  end if;

  select * into v_campaign from public.campaigns where outlet_id = p_outlet_id for update;
  if not found or v_campaign.status <> 'paused' or v_campaign.active_version_id is null then
    raise exception 'campaign_cannot_resume' using errcode = '22023';
  end if;

  select * into v_version from public.campaign_versions where id = v_campaign.active_version_id;
  select count(*) into v_future_count
  from jsonb_array_elements_text(v_version.active_dates) as d(val)
  where (d.val)::date > v_today
    and (d.val)::date between v_version.period_start_date and v_version.period_end_date;

  if v_future_count = 0 then
    raise exception 'no_future_return_date' using errcode = '22023';
  end if;

  select * into v_period from public.funding_periods where id = v_campaign.funding_period_id for share;
  if not found or (v_period.budget_cap_paise - v_period.spent_paise - v_period.reserved_paise) < v_version.reward_cost_paise then
    raise exception 'insufficient_available_budget' using errcode = '22023';
  end if;

  update public.campaigns
  set status = 'approved'
  where id = v_campaign.id
  returning * into v_campaign;

  insert into public.campaign_history (campaign_id, outlet_id, version_id, action, actor_id, note)
  values (v_campaign.id, p_outlet_id, v_campaign.active_version_id, 'resumed', v_user_id, 'Campaign resumed by owner.');

  return v_campaign;
end;
$$;

-- Owner-only transactional funding cap update (enforces cap >= spent + reserved).
create or replace function public.update_funding_cap(
  p_outlet_id uuid,
  p_funding_period_id uuid,
  p_new_cap_paise bigint
)
returns public.funding_periods
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_period public.funding_periods;
  v_campaign_id uuid;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  if p_new_cap_paise is null or p_new_cap_paise < 0 then
    raise exception 'invalid_budget_cap' using errcode = '22023';
  end if;

  select * into v_period
  from public.funding_periods
  where id = p_funding_period_id and outlet_id = p_outlet_id
  for update;

  if not found then
    raise exception 'funding_period_not_found' using errcode = 'P0002';
  end if;

  if p_new_cap_paise < (v_period.spent_paise + v_period.reserved_paise) then
    raise exception 'cap_below_commitments' using errcode = '22023';
  end if;

  update public.funding_periods
  set budget_cap_paise = p_new_cap_paise
  where id = v_period.id
  returning * into v_period;

  select id into v_campaign_id from public.campaigns where outlet_id = p_outlet_id;
  if found then
    insert into public.campaign_history (campaign_id, outlet_id, action, actor_id, note)
    values (v_campaign_id, p_outlet_id, 'cap_updated', v_user_id, 'Budget cap updated (server checked against commitments).');
  end if;

  return v_period;
end;
$$;

-- Staff-safe operational terms reader (NEVER returns drafts or any financial fields).
create or replace function public.get_staff_approved_offer(p_outlet_id uuid)
returns table (
  campaign_status text,
  version_number integer,
  name text,
  qualifying_purchase text,
  reward_item text,
  guest_terms text,
  period_start_date date,
  period_end_date date,
  weekday integer,
  start_time_local text,
  end_time_local text,
  timezone text,
  active_dates jsonb,
  comparison_dates jsonb,
  approved_at timestamptz
)
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    c.status as campaign_status,
    v.version_number,
    v.name,
    v.qualifying_purchase,
    v.reward_item,
    v.guest_terms,
    v.period_start_date,
    v.period_end_date,
    v.weekday,
    v.start_time_local,
    v.end_time_local,
    v.timezone,
    v.active_dates,
    v.comparison_dates,
    v.approved_at
  from public.campaigns c
  join public.campaign_versions v on v.id = c.active_version_id
  where c.outlet_id = p_outlet_id
    and public.is_outlet_member(p_outlet_id)
    and v.is_draft = false
    and v.state = 'approved';
$$;

-- ---------------------------------------------------------------------------
-- 8. Row-Level Security & Least-Privilege Grants
-- ---------------------------------------------------------------------------

alter table public.funding_periods enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_versions enable row level security;
alter table public.campaign_commitments enable row level security;
alter table public.campaign_history enable row level security;

revoke all on table public.funding_periods from public, anon, authenticated;
revoke all on table public.campaigns from public, anon, authenticated;
revoke all on table public.campaign_versions from public, anon, authenticated;
revoke all on table public.campaign_commitments from public, anon, authenticated;
revoke all on table public.campaign_history from public, anon, authenticated;

-- Owners read their own outlet's budget, campaign, versions, commitments & history.
-- Staff have ZERO direct table SELECT on campaign_versions / funding_periods / commitments / history
-- so drafts and private financial assumptions can never leak over PostgREST.
grant select on table public.funding_periods to authenticated;
grant select on table public.campaigns to authenticated;
grant select on table public.campaign_versions to authenticated;
grant select on table public.campaign_commitments to authenticated;
grant select on table public.campaign_history to authenticated;

drop policy if exists funding_periods_owner_select on public.funding_periods;
create policy funding_periods_owner_select
  on public.funding_periods for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists campaigns_owner_select on public.campaigns;
create policy campaigns_owner_select
  on public.campaigns for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists campaign_versions_owner_select on public.campaign_versions;
create policy campaign_versions_owner_select
  on public.campaign_versions for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists campaign_commitments_owner_select on public.campaign_commitments;
create policy campaign_commitments_owner_select
  on public.campaign_commitments for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists campaign_history_owner_select on public.campaign_history;
create policy campaign_history_owner_select
  on public.campaign_history for select to authenticated
  using (public.is_outlet_owner(outlet_id));

-- Lock down RPC execution grants.
revoke all on function public.save_campaign_draft(uuid, integer, jsonb) from public, anon;
revoke all on function public.approve_campaign_draft(uuid, integer, text, date) from public, anon;
revoke all on function public.pause_campaign(uuid) from public, anon;
revoke all on function public.resume_campaign(uuid, date) from public, anon;
revoke all on function public.update_funding_cap(uuid, uuid, bigint) from public, anon;
revoke all on function public.get_staff_approved_offer(uuid) from public, anon;

grant execute on function public.save_campaign_draft(uuid, integer, jsonb) to authenticated;
grant execute on function public.approve_campaign_draft(uuid, integer, text, date) to authenticated;
grant execute on function public.pause_campaign(uuid) to authenticated;
grant execute on function public.resume_campaign(uuid, date) to authenticated;
grant execute on function public.update_funding_cap(uuid, uuid, bigint) to authenticated;
grant execute on function public.get_staff_approved_offer(uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on table public.funding_periods to service_role;
    grant all on table public.campaigns to service_role;
    grant all on table public.campaign_versions to service_role;
    grant all on table public.campaign_commitments to service_role;
    grant all on table public.campaign_history to service_role;
    grant execute on all functions in schema public to service_role;
  end if;
end $$;
