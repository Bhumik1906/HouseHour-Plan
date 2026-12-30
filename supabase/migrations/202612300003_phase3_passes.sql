-- HouseHour Phase 3 Migration (additive over Phases 1 & 2)
-- Scope: Real counter issuance, single-use claim invitations, saved guest passes,
-- atomic redemption, idempotent expiry reconciliation, and owner-only corrections.
--
-- Security invariants:
--   - Raw claim, guest-access, redeem, and manual codes are NEVER stored in the DB;
--     only SHA-256 hashes are persisted.
--   - Displaying an invitation NEVER reserves budget.
--   - Claiming atomically consumes the invitation, creates the pass, creates a
--     campaign_commitments row, and increments funding_periods.reserved_paise.
--   - Redemption atomically converts reserved -> spent ONCE inside the original window.
--   - Expiry releases the original reservation back to available ONCE.
--   - Pause blocks new claims (including unused invitations) while keeping previously
--     issued passes redeemable in their original windows.

-- ---------------------------------------------------------------------------
-- 1. Pass Invitations (short-lived single-use claim invitations; zero balance effect)
-- ---------------------------------------------------------------------------

create table if not exists public.pass_invitations (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  campaign_version_id uuid not null references public.campaign_versions (id) on delete restrict,
  funding_period_id uuid not null references public.funding_periods (id) on delete restrict,
  return_date date not null,
  start_time_local text not null,
  end_time_local text not null,
  qualifying_purchase text not null,
  reward_item text not null,
  reward_cost_paise bigint not null check (reward_cost_paise > 0),

  -- SHA-256 hashes only (raw tokens/codes never persisted)
  claim_token_hash text not null unique check (char_length(claim_token_hash) = 64),
  manual_code_hash text not null check (char_length(manual_code_hash) = 64),

  status text not null default 'active' check (
    status in ('active', 'claimed', 'superseded', 'expired', 'cancelled')
  ),
  expires_at timestamptz not null,
  issued_by uuid not null references auth.users (id) on delete restrict,
  issue_idempotency_key text not null unique,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pass_invitations_outlet_status_idx
  on public.pass_invitations (outlet_id, status, expires_at desc);

create index if not exists pass_invitations_manual_hash_idx
  on public.pass_invitations (manual_code_hash)
  where status = 'active';

drop trigger if exists pass_invitations_set_updated_at on public.pass_invitations;
create trigger pass_invitations_set_updated_at
  before update on public.pass_invitations
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Return Passes (saved guest pass; immutable approved terms & unit cost)
-- ---------------------------------------------------------------------------

create table if not exists public.return_passes (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  approved_version_id uuid not null references public.campaign_versions (id) on delete restrict,
  funding_period_id uuid not null references public.funding_periods (id) on delete restrict,
  invitation_id uuid not null unique references public.pass_invitations (id) on delete restrict,
  commitment_id uuid unique references public.campaign_commitments (id) on delete restrict,

  -- Separate hashed credentials: guest durable access vs counter redemption
  guest_access_token_hash text not null unique check (char_length(guest_access_token_hash) = 64),
  redeem_token_hash text not null unique check (char_length(redeem_token_hash) = 64),
  manual_redeem_code_hash text not null unique check (char_length(manual_redeem_code_hash) = 64),

  -- Immutable snapshot copied at claim time (never rewritten by later offer edits)
  cafe_name_snapshot text not null,
  qualifying_purchase text not null,
  reward_item text not null,
  return_date date not null,
  start_time_local text not null,
  end_time_local text not null,
  timezone text not null default 'Asia/Kolkata' check (timezone = 'Asia/Kolkata'),
  reward_cost_paise bigint not null check (reward_cost_paise > 0),

  status text not null default 'active' check (
    status in ('active', 'used', 'expired', 'corrected')
  ),
  claim_idempotency_key text not null unique,
  redeem_idempotency_key text unique,
  claimed_at timestamptz not null default now(),
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users (id) on delete restrict,
  expired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists return_passes_outlet_status_idx
  on public.return_passes (outlet_id, status, return_date);

create index if not exists return_passes_period_status_idx
  on public.return_passes (funding_period_id, status);

drop trigger if exists return_passes_set_updated_at on public.return_passes;
create trigger return_passes_set_updated_at
  before update on public.return_passes
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Accounting Corrections (owner-only append-only audit trail)
-- ---------------------------------------------------------------------------

create table if not exists public.accounting_corrections (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  pass_id uuid not null references public.return_passes (id) on delete restrict,
  funding_period_id uuid not null references public.funding_periods (id) on delete restrict,
  previous_status text not null,
  new_status text not null,
  return_funds boolean not null default false,
  amount_paise bigint not null default 0 check (amount_paise >= 0),
  accounting_effect text not null,
  reason text not null check (char_length(trim(reason)) >= 5 and char_length(reason) <= 500),
  actor_id uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists accounting_corrections_outlet_idx
  on public.accounting_corrections (outlet_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. Helper: compute exact IST window timestamps for a return_date + local HH:MM
-- ---------------------------------------------------------------------------

create or replace function public.ist_window_start(p_date date, p_hhmm text)
returns timestamptz
language sql
immutable
as $$
  select ((p_date::text || ' ' || p_hhmm || ':00+05:30'))::timestamptz;
$$;

create or replace function public.ist_window_end(p_date date, p_hhmm text)
returns timestamptz
returns null on null input
language sql
immutable
as $$
  select ((p_date::text || ' ' || p_hhmm || ':00+05:30'))::timestamptz;
$$;

-- ---------------------------------------------------------------------------
-- 5. Atomic RPC: Issue single-use claim invitation (staff or owner; ZERO reserve)
-- ---------------------------------------------------------------------------

create or replace function public.issue_pass_invitation(
  p_outlet_id uuid,
  p_claim_token_hash text,
  p_manual_code_hash text,
  p_issue_idempotency_key text,
  p_ttl_seconds integer default 90,
  p_server_now timestamptz default null
)
returns public.pass_invitations
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := coalesce(p_server_now, now());
  v_today date := (v_now at time zone 'Asia/Kolkata')::date;
  v_existing public.pass_invitations;
  v_outlet public.outlets;
  v_campaign public.campaigns;
  v_version public.campaign_versions;
  v_period public.funding_periods;
  v_next_date date;
  v_ttl integer := greatest(30, least(300, coalesce(p_ttl_seconds, 90)));
  v_created public.pass_invitations;
begin
  if v_user_id is null or not public.is_outlet_member(p_outlet_id) then
    raise exception 'staff_permission_required' using errcode = '42501';
  end if;

  -- Idempotency check (safe double-tap / retry)
  select * into v_existing
  from public.pass_invitations
  where issue_idempotency_key = trim(p_issue_idempotency_key)
    and outlet_id = p_outlet_id;
  if found then
    return v_existing;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_outlet_id::text, 3));

  select * into v_outlet from public.outlets where id = p_outlet_id;
  if v_outlet.entitled_plan not in ('automate', 'campaign_partner') then
    raise exception 'package_not_eligible' using errcode = '42501';
  end if;

  select * into v_campaign from public.campaigns where outlet_id = p_outlet_id;
  if not found or v_campaign.status <> 'approved' or v_campaign.active_version_id is null then
    raise exception 'campaign_not_active' using errcode = '22023';
  end if;

  select * into v_version from public.campaign_versions where id = v_campaign.active_version_id;
  select * into v_period from public.funding_periods where id = v_campaign.funding_period_id;

  -- Pick strictly future active date inside funded period (skip comparison dates)
  select min((d.val)::date) into v_next_date
  from jsonb_array_elements_text(v_version.active_dates) as d(val)
  where (d.val)::date > v_today
    and (d.val)::date between v_period.start_date and v_period.end_date
    and not exists (
      select 1 from jsonb_array_elements_text(v_version.comparison_dates) as c(cval)
      where (c.cval)::date = (d.val)::date
    );

  if v_next_date is null then
    raise exception 'no_future_return_date' using errcode = '22023';
  end if;

  -- Apparent capacity check (displaying invitation NEVER reserves money)
  if (v_period.budget_cap_paise - v_period.spent_paise - v_period.reserved_paise) < v_version.reward_cost_paise then
    raise exception 'insufficient_available_budget' using errcode = '22023';
  end if;

  -- Explicit reissue / new issue supersedes previous unclaimed active invitations for this issuer
  update public.pass_invitations
  set status = 'superseded'
  where outlet_id = p_outlet_id
    and issued_by = v_user_id
    and status = 'active';

  insert into public.pass_invitations (
    outlet_id, campaign_id, campaign_version_id, funding_period_id,
    return_date, start_time_local, end_time_local,
    qualifying_purchase, reward_item, reward_cost_paise,
    claim_token_hash, manual_code_hash, status, expires_at,
    issued_by, issue_idempotency_key
  ) values (
    p_outlet_id, v_campaign.id, v_version.id, v_period.id,
    v_next_date, v_version.start_time_local, v_version.end_time_local,
    v_version.qualifying_purchase, v_version.reward_item, v_version.reward_cost_paise,
    p_claim_token_hash, p_manual_code_hash, 'active', v_now + make_interval(secs => v_ttl),
    v_user_id, trim(p_issue_idempotency_key)
  )
  returning * into v_created;

  return v_created;
end;
$$;

-- Cancel an active unclaimed invitation (staff or owner at that outlet)
create or replace function public.cancel_pass_invitation(
  p_outlet_id uuid,
  p_invitation_id uuid
)
returns public.pass_invitations
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_inv public.pass_invitations;
begin
  if v_user_id is null or not public.is_outlet_member(p_outlet_id) then
    raise exception 'staff_permission_required' using errcode = '42501';
  end if;

  update public.pass_invitations
  set status = 'cancelled'
  where id = p_invitation_id
    and outlet_id = p_outlet_id
    and status = 'active'
  returning * into v_inv;

  if not found then
    raise exception 'invitation_not_active' using errcode = '22023';
  end if;

  return v_inv;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Atomic RPC: Claim invitation EXACTLY ONCE (server service_role only)
--    Rechecks everything, reserves budget, inserts commitment & return_pass.
-- ---------------------------------------------------------------------------

create or replace function public.claim_pass_invitation(
  p_claim_token_hash text,
  p_confirmed_version_id uuid,
  p_confirmed_return_date date,
  p_guest_access_token_hash text,
  p_redeem_token_hash text,
  p_manual_redeem_code_hash text,
  p_claim_idempotency_key text,
  p_server_now timestamptz default null
)
returns public.return_passes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := coalesce(p_server_now, now());
  v_today date := (v_now at time zone 'Asia/Kolkata')::date;
  v_inv public.pass_invitations;
  v_existing_pass public.return_passes;
  v_outlet public.outlets;
  v_campaign public.campaigns;
  v_version public.campaign_versions;
  v_period public.funding_periods;
  v_next_date date;
  v_commitment_id uuid;
  v_pass public.return_passes;
begin
  -- Same-browser retry recovers original pass safely
  select * into v_existing_pass
  from public.return_passes
  where claim_idempotency_key = trim(p_claim_idempotency_key);
  if found then
    return v_existing_pass;
  end if;

  -- Lock invitation row exclusively so competing claims serialize deterministically
  select * into v_inv
  from public.pass_invitations
  where claim_token_hash = p_claim_token_hash
     or (manual_code_hash = p_claim_token_hash and status = 'active')
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'invitation_invalid' using errcode = 'P0002';
  end if;

  if v_inv.status = 'claimed' then
    -- Different claimant trying to reuse a consumed invitation is strictly denied
    raise exception 'invitation_already_claimed' using errcode = '23505';
  end if;

  if v_inv.status <> 'active' then
    raise exception 'invitation_not_active' using errcode = '22023';
  end if;

  if v_inv.expires_at <= v_now then
    update public.pass_invitations set status = 'expired' where id = v_inv.id;
    raise exception 'invitation_expired' using errcode = '22023';
  end if;

  select * into v_outlet from public.outlets where id = v_inv.outlet_id for share;
  if v_outlet.entitled_plan not in ('automate', 'campaign_partner') then
    raise exception 'package_not_eligible' using errcode = '42501';
  end if;

  select * into v_campaign from public.campaigns where id = v_inv.campaign_id for share;
  if not found or v_campaign.status <> 'approved' or v_campaign.active_version_id is null then
    raise exception 'campaign_paused_or_inactive' using errcode = '22023';
  end if;

  -- Stop if offer terms changed between issuing and claiming
  if v_campaign.active_version_id <> v_inv.campaign_version_id
     or (p_confirmed_version_id is not null and v_campaign.active_version_id <> p_confirmed_version_id)
  then
    raise exception 'offer_terms_changed' using errcode = '40001';
  end if;

  select * into v_version from public.campaign_versions where id = v_campaign.active_version_id;

  -- Lock authoritative funding period row to serialize competing last-slot claims & cap reductions
  select * into v_period from public.funding_periods where id = v_inv.funding_period_id for update;

  -- Recompute strictly future active return date (handles midnight rollover!)
  select min((d.val)::date) into v_next_date
  from jsonb_array_elements_text(v_version.active_dates) as d(val)
  where (d.val)::date > v_today
    and (d.val)::date between v_period.start_date and v_period.end_date
    and not exists (
      select 1 from jsonb_array_elements_text(v_version.comparison_dates) as c(cval)
      where (c.cval)::date = (d.val)::date
    );

  if v_next_date is null then
    raise exception 'no_future_return_date' using errcode = '22023';
  end if;

  if p_confirmed_return_date is not null and v_next_date <> p_confirmed_return_date then
    raise exception 'return_date_changed' using errcode = '40001';
  end if;

  -- Budget floor check inside the exact same transaction
  if (v_period.budget_cap_paise - v_period.spent_paise - v_period.reserved_paise) < v_version.reward_cost_paise then
    raise exception 'insufficient_available_budget' using errcode = '22023';
  end if;

  -- 1) Consume invitation
  update public.pass_invitations
  set status = 'claimed', claimed_at = v_now
  where id = v_inv.id;

  -- 2) Reserve authoritative budget
  update public.funding_periods
  set reserved_paise = reserved_paise + v_version.reward_cost_paise
  where id = v_period.id;

  -- 3) Create commitment row preserving original unit cost
  insert into public.campaign_commitments (
    outlet_id, campaign_id, funding_period_id, version_id,
    return_date, reward_cost_paise, status, idempotency_key
  ) values (
    v_inv.outlet_id, v_campaign.id, v_period.id, v_version.id,
    v_next_date, v_version.reward_cost_paise, 'reserved', 'claim:' || v_inv.id::text
  )
  returning id into v_commitment_id;

  -- 4) Create saved return pass
  insert into public.return_passes (
    outlet_id, campaign_id, approved_version_id, funding_period_id,
    invitation_id, commitment_id,
    guest_access_token_hash, redeem_token_hash, manual_redeem_code_hash,
    cafe_name_snapshot, qualifying_purchase, reward_item,
    return_date, start_time_local, end_time_local, timezone, reward_cost_paise,
    status, claim_idempotency_key, claimed_at
  ) values (
    v_inv.outlet_id, v_campaign.id, v_version.id, v_period.id,
    v_inv.id, v_commitment_id,
    p_guest_access_token_hash, p_redeem_token_hash, p_manual_redeem_code_hash,
    v_outlet.name, v_version.qualifying_purchase, v_version.reward_item,
    v_next_date, v_version.start_time_local, v_version.end_time_local, 'Asia/Kolkata',
    v_version.reward_cost_paise,
    'active', trim(p_claim_idempotency_key), v_now
  )
  returning * into v_pass;

  return v_pass;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Atomic RPC: Redeem return pass EXACTLY ONCE (staff/owner at matching outlet)
--    Validates original approved terms, server IST window, converts reserved -> spent.
--    Works even if campaign is paused or cap is exhausted (already funded!).
-- ---------------------------------------------------------------------------

create or replace function public.redeem_return_pass(
  p_outlet_id uuid,
  p_redeem_hash text,
  p_redeem_idempotency_key text,
  p_server_now timestamptz default null
)
returns public.return_passes
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := coalesce(p_server_now, now());
  v_pass public.return_passes;
  v_period public.funding_periods;
  v_win_start timestamptz;
  v_win_end timestamptz;
begin
  if v_user_id is null or not public.is_outlet_member(p_outlet_id) then
    raise exception 'staff_permission_required' using errcode = '42501';
  end if;

  -- Idempotent retry recovers confirmed success safely
  select * into v_pass
  from public.return_passes
  where redeem_idempotency_key = trim(p_redeem_idempotency_key)
    and outlet_id = p_outlet_id;
  if found then
    return v_pass;
  end if;

  -- Lock pass row exclusively to serialize competing scans
  select * into v_pass
  from public.return_passes
  where redeem_token_hash = p_redeem_hash
     or manual_redeem_code_hash = p_redeem_hash
  for update;

  if not found then
    raise exception 'invalid_pass_code' using errcode = 'P0002';
  end if;

  if v_pass.outlet_id <> p_outlet_id then
    raise exception 'wrong_outlet' using errcode = '42501';
  end if;

  if v_pass.status = 'used' then
    raise exception 'already_used' using errcode = '23505';
  end if;

  if v_pass.status = 'expired' then
    raise exception 'pass_expired' using errcode = '22023';
  end if;

  if v_pass.status <> 'active' then
    raise exception 'pass_not_redeemable' using errcode = '22023';
  end if;

  v_win_start := public.ist_window_start(v_pass.return_date, v_pass.start_time_local);
  v_win_end := public.ist_window_end(v_pass.return_date, v_pass.end_time_local);

  if v_now < v_win_start then
    raise exception 'too_early' using errcode = '22023';
  end if;

  if v_now >= v_win_end then
    -- Lazily expire if background reconciliation hasn't run yet
    perform public.reconcile_expired_passes(v_now);
    raise exception 'pass_expired' using errcode = '22023';
  end if;

  select * into v_period from public.funding_periods where id = v_pass.funding_period_id for update;

  -- Convert reserved -> spent ONCE (leaves available unchanged!)
  update public.funding_periods
  set
    reserved_paise = reserved_paise - v_pass.reward_cost_paise,
    spent_paise = spent_paise + v_pass.reward_cost_paise
  where id = v_period.id;

  if v_pass.commitment_id is not null then
    update public.campaign_commitments
    set status = 'spent'
    where id = v_pass.commitment_id and status = 'reserved';
  end if;

  update public.return_passes
  set
    status = 'used',
    redeemed_at = v_now,
    redeemed_by = v_user_id,
    redeem_idempotency_key = trim(p_redeem_idempotency_key)
  where id = v_pass.id
  returning * into v_pass;

  return v_pass;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Retry-safe Expiry Reconciliation (releases reserved -> available ONCE)
-- ---------------------------------------------------------------------------

create or replace function public.reconcile_expired_passes(
  p_server_now timestamptz default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := coalesce(p_server_now, now());
  v_rec record;
  v_count integer := 0;
begin
  -- Expire unclaimed invitations whose TTL elapsed (zero budget effect)
  update public.pass_invitations
  set status = 'expired'
  where status = 'active' and expires_at <= v_now;

  -- Expire active passes past end_time_local IST and release reservation ONCE
  for v_rec in
    select p.id, p.funding_period_id, p.commitment_id, p.reward_cost_paise
    from public.return_passes p
    where p.status = 'active'
      and public.ist_window_end(p.return_date, p.end_time_local) <= v_now
    for update skip locked
  loop
    update public.funding_periods
    set reserved_paise = greatest(0, reserved_paise - v_rec.reward_cost_paise)
    where id = v_rec.funding_period_id;

    if v_rec.commitment_id is not null then
      update public.campaign_commitments
      set status = 'released'
      where id = v_rec.commitment_id and status = 'reserved';
    end if;

    update public.return_passes
    set status = 'expired', expired_at = v_now
    where id = v_rec.id and status = 'active';

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Owner-only Append-Only Accounting Correction
--    Explicitly distinguishes record correction vs returning funds.
-- ---------------------------------------------------------------------------

create or replace function public.record_owner_correction(
  p_outlet_id uuid,
  p_pass_id uuid,
  p_reason text,
  p_return_funds boolean default false
)
returns public.accounting_corrections
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_pass public.return_passes;
  v_period public.funding_periods;
  v_effect text;
  v_amount bigint := 0;
  v_corr public.accounting_corrections;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  if p_reason is null or char_length(trim(p_reason)) < 5 then
    raise exception 'correction_reason_required' using errcode = '22023';
  end if;

  select * into v_pass
  from public.return_passes
  where id = p_pass_id and outlet_id = p_outlet_id
  for update;

  if not found then
    raise exception 'pass_not_found' using errcode = 'P0002';
  end if;

  select * into v_period from public.funding_periods where id = v_pass.funding_period_id for update;

  if p_return_funds then
    if v_pass.status = 'used' then
      -- Explicit return of recorded spent funds (does NOT silently reopen pass for reuse)
      update public.funding_periods
      set spent_paise = greatest(0, spent_paise - v_pass.reward_cost_paise)
      where id = v_period.id;
      v_amount := v_pass.reward_cost_paise;
      v_effect := 'spent_returned_to_available_pass_closed';
    elsif v_pass.status = 'active' then
      update public.funding_periods
      set reserved_paise = greatest(0, reserved_paise - v_pass.reward_cost_paise)
      where id = v_period.id;
      if v_pass.commitment_id is not null then
        update public.campaign_commitments set status = 'released' where id = v_pass.commitment_id;
      end if;
      v_amount := v_pass.reward_cost_paise;
      v_effect := 'reservation_released_pass_corrected';
    else
      v_effect := 'note_only_no_funds_returned';
    end if;
  else
    v_effect := 'record_note_only_no_budget_change';
  end if;

  insert into public.accounting_corrections (
    outlet_id, pass_id, funding_period_id,
    previous_status, new_status, return_funds, amount_paise,
    accounting_effect, reason, actor_id
  ) values (
    p_outlet_id, v_pass.id, v_pass.funding_period_id,
    v_pass.status,
    case when p_return_funds and v_pass.status in ('used', 'active') then 'corrected' else v_pass.status end,
    p_return_funds, v_amount, v_effect, trim(p_reason), v_user_id
  )
  returning * into v_corr;

  if p_return_funds and v_pass.status in ('used', 'active') then
    update public.return_passes set status = 'corrected' where id = v_pass.id;
  end if;

  return v_corr;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Row-Level Security & Least-Privilege Grants
-- ---------------------------------------------------------------------------

alter table public.pass_invitations enable row level security;
alter table public.return_passes enable row level security;
alter table public.accounting_corrections enable row level security;

revoke all on table public.pass_invitations from public, anon, authenticated;
revoke all on table public.return_passes from public, anon, authenticated;
revoke all on table public.accounting_corrections from public, anon, authenticated;

-- Owners can read their outlet's passes & corrections (no raw tokens exist in table).
grant select on table public.return_passes to authenticated;
grant select on table public.accounting_corrections to authenticated;

drop policy if exists return_passes_owner_select on public.return_passes;
create policy return_passes_owner_select
  on public.return_passes for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists accounting_corrections_owner_select on public.accounting_corrections;
create policy accounting_corrections_owner_select
  on public.accounting_corrections for select to authenticated
  using (public.is_outlet_owner(outlet_id));

-- Lock down RPC execution grants
revoke all on function public.issue_pass_invitation(uuid, text, text, text, integer, timestamptz) from public, anon;
revoke all on function public.cancel_pass_invitation(uuid, uuid) from public, anon;
revoke all on function public.claim_pass_invitation(text, uuid, date, text, text, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.redeem_return_pass(uuid, text, text, timestamptz) from public, anon;
revoke all on function public.reconcile_expired_passes(timestamptz) from public, anon, authenticated;
revoke all on function public.record_owner_correction(uuid, uuid, text, boolean) from public, anon;

grant execute on function public.issue_pass_invitation(uuid, text, text, text, integer, timestamptz) to authenticated;
grant execute on function public.cancel_pass_invitation(uuid, uuid) to authenticated;
grant execute on function public.redeem_return_pass(uuid, text, text, timestamptz) to authenticated;
grant execute on function public.record_owner_correction(uuid, uuid, text, boolean) to authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on table public.pass_invitations to service_role;
    grant all on table public.return_passes to service_role;
    grant all on table public.accounting_corrections to service_role;
    grant execute on all functions in schema public to service_role;
  end if;
end $$;
