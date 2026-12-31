-- HouseHour Phase 4 Migration (additive over Phases 1, 2 & 3)
-- Scope: Weekly owner reports, append-only revision history, owner-entered
-- aggregate bill counts (with correction audit), and reliable job run logs.
--
-- Security & accounting invariants:
--   - Existing Phase 1, 2 & 3 tables and migrations remain intact.
--   - Zero anon or staff access to private reports, financial summaries, or bill counts.
--   - One logical report per (outlet_id, week_start_date) enforced by UNIQUE constraint.
--   - Late corrections / bill updates create a new revision on the same logical report
--     while appending the prior snapshot to weekly_report_revisions.
--   - No transaction IDs, customer names, itemised orders, or receipt images stored.

-- ---------------------------------------------------------------------------
-- 1. Weekly Reports (one logical report per outlet & Monday-Sunday IST week)
-- ---------------------------------------------------------------------------

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  week_start_date date not null,
  week_end_date date not null,
  cutoff_at timestamptz not null,
  status text not null check (
    status in ('generated', 'partial_initial', 'no_activity', 'held_for_review', 'failed')
  ),
  calculation_version text not null default 'p4.v1',
  revision integer not null default 1 check (revision >= 1),
  delivery_status text not null default 'in_app_ready' check (
    delivery_status in ('in_app_ready', 'queued', 'delivered', 'failed')
  ),
  is_partial boolean not null default false,
  has_incomplete_cohort boolean not null default false,

  -- Reconciled weekly activity equation:
  -- closing = opening + issued - redeemed - expired + correction_net_outstanding
  opening_outstanding integer not null default 0 check (opening_outstanding >= 0),
  issued_count integer not null default 0 check (issued_count >= 0),
  redeemed_count integer not null default 0 check (redeemed_count >= 0),
  expired_count integer not null default 0 check (expired_count >= 0),
  correction_net_outstanding integer not null default 0,
  closing_outstanding integer not null default 0 check (closing_outstanding >= 0),

  -- Weekly monetary activity in integer paise (at ORIGINAL unit costs)
  weekly_reward_spend_paise bigint not null default 0 check (weekly_reward_spend_paise >= 0),
  weekly_issued_reserve_paise bigint not null default 0 check (weekly_issued_reserve_paise >= 0),
  weekly_expired_release_paise bigint not null default 0 check (weekly_expired_release_paise >= 0),

  -- Cohort outcomes for passes issued INSIDE this week (kept separate from weekly activity!)
  cohort_issued_count integer not null default 0 check (cohort_issued_count >= 0),
  cohort_redeemed_count integer not null default 0 check (cohort_redeemed_count >= 0),
  cohort_expired_count integer not null default 0 check (cohort_expired_count >= 0),
  cohort_outstanding_count integer not null default 0 check (cohort_outstanding_count >= 0),

  -- Structured snapshots (separate funding periods, comparisons, economics, recommendation)
  period_summaries jsonb not null default '[]'::jsonb,
  correction_events jsonb not null default '[]'::jsonb,
  comparison_summary jsonb not null default '{}'::jsonb,
  economics_summary jsonb not null default '{}'::jsonb,
  recommendation jsonb not null default '{}'::jsonb,
  source_refs jsonb not null default '{}'::jsonb,
  takeaway_text text not null default '',
  diagnostic_note text,
  revision_reason text not null default 'Initial scheduled generation',

  generated_at timestamptz not null default now(),
  revised_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_reports_unique_outlet_week unique (outlet_id, week_start_date),
  constraint weekly_reports_7_day_week check (week_end_date = week_start_date + 6)
);

create index if not exists weekly_reports_outlet_week_idx
  on public.weekly_reports (outlet_id, week_start_date desc);

drop trigger if exists weekly_reports_set_updated_at on public.weekly_reports;
create trigger weekly_reports_set_updated_at
  before update on public.weekly_reports
  for each row
  execute function public.set_updated_at();

-- Append-only revision snapshots for auditability
create table if not exists public.weekly_report_revisions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.weekly_reports (id) on delete cascade,
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  revision integer not null check (revision >= 1),
  status text not null,
  reason text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  constraint weekly_report_revisions_unique unique (report_id, revision)
);

create index if not exists weekly_report_revisions_report_idx
  on public.weekly_report_revisions (report_id, revision desc);

-- ---------------------------------------------------------------------------
-- 2. Owner-Entered Aggregate Window Bill Counts (no customer/receipt data)
-- ---------------------------------------------------------------------------

create table if not exists public.window_bill_counts (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  campaign_version_id uuid references public.campaign_versions (id) on delete set null,
  window_date date not null,
  window_kind text not null check (window_kind in ('offer', 'comparison')),
  start_time_local text not null default '14:00' check (start_time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time_local text not null default '17:00' check (end_time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 1440),
  -- NULL means unknown/missing; 0 means confirmed zero qualifying paid bills.
  window_bills integer check (window_bills is null or window_bills >= 0),
  whole_day_bills integer check (whole_day_bills is null or whole_day_bills >= 0),
  -- Optional exclusion flag (closure, holiday, special_event, missing_coverage, disputed, different_version)
  exclusion_reason text check (
    exclusion_reason is null or exclusion_reason in (
      'closure', 'holiday', 'special_event', 'missing_coverage', 'disputed', 'different_version', 'incomplete_followup'
    )
  ),
  notes text not null default '' check (char_length(notes) <= 300),
  revision integer not null default 1 check (revision >= 1),
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint window_bill_counts_unique unique (outlet_id, window_date),
  constraint window_bill_counts_day_gte_window check (
    whole_day_bills is null or window_bills is null or whole_day_bills >= window_bills
  )
);

create index if not exists window_bill_counts_outlet_date_idx
  on public.window_bill_counts (outlet_id, window_date desc);

drop trigger if exists window_bill_counts_set_updated_at on public.window_bill_counts;
create trigger window_bill_counts_set_updated_at
  before update on public.window_bill_counts
  for each row
  execute function public.set_updated_at();

create table if not exists public.window_bill_count_history (
  id uuid primary key default gen_random_uuid(),
  bill_count_id uuid not null references public.window_bill_counts (id) on delete cascade,
  outlet_id uuid not null references public.outlets (id) on delete cascade,
  revision integer not null,
  previous_window_bills integer,
  new_window_bills integer,
  previous_whole_day_bills integer,
  new_whole_day_bills integer,
  previous_exclusion_reason text,
  new_exclusion_reason text,
  reason text not null default 'Owner update' check (char_length(reason) <= 300),
  actor_id uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Reporting Job Run Log (server-only audit & idempotency diagnostics)
-- ---------------------------------------------------------------------------

create table if not exists public.report_job_runs (
  id uuid primary key default gen_random_uuid(),
  week_start_date date not null,
  trigger_kind text not null check (trigger_kind in ('scheduled', 'manual_cli', 'preview_api')),
  status text not null check (status in ('running', 'completed', 'partial_failure', 'failed')),
  outlets_processed integer not null default 0,
  outlets_failed integer not null default 0,
  error_summary text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- 4. Owner-only RPC: Upsert aggregate bill count with explicit correction log
-- ---------------------------------------------------------------------------

create or replace function public.upsert_window_bill_count(
  p_outlet_id uuid,
  p_window_date date,
  p_window_kind text,
  p_start_time_local text,
  p_end_time_local text,
  p_duration_minutes integer,
  p_window_bills integer,
  p_whole_day_bills integer,
  p_exclusion_reason text default null,
  p_notes text default '',
  p_reason text default 'Owner entry',
  p_campaign_version_id uuid default null
)
returns public.window_bill_counts
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing public.window_bill_counts;
  v_saved public.window_bill_counts;
begin
  if v_user_id is null or not public.is_outlet_owner(p_outlet_id) then
    raise exception 'owner_permission_required' using errcode = '42501';
  end if;

  if p_window_bills is not null and p_window_bills < 0 then
    raise exception 'invalid_window_bills' using errcode = '22023';
  end if;
  if p_whole_day_bills is not null and p_whole_day_bills < 0 then
    raise exception 'invalid_whole_day_bills' using errcode = '22023';
  end if;
  if p_whole_day_bills is not null and p_window_bills is not null and p_whole_day_bills < p_window_bills then
    raise exception 'day_total_below_window' using errcode = '22023';
  end if;
  if p_window_kind not in ('offer', 'comparison') then
    raise exception 'invalid_window_kind' using errcode = '22023';
  end if;

  select * into v_existing
  from public.window_bill_counts
  where outlet_id = p_outlet_id and window_date = p_window_date
  for update;

  if found then
    -- No-op idempotency: if values are identical, return existing row without bumping revision.
    if v_existing.window_bills is not distinct from p_window_bills
       and v_existing.whole_day_bills is not distinct from p_whole_day_bills
       and v_existing.window_kind = p_window_kind
       and v_existing.exclusion_reason is not distinct from p_exclusion_reason
       and v_existing.notes = coalesce(trim(p_notes), '')
    then
      return v_existing;
    end if;

    update public.window_bill_counts
    set
      campaign_version_id = coalesce(p_campaign_version_id, v_existing.campaign_version_id),
      window_kind = p_window_kind,
      start_time_local = p_start_time_local,
      end_time_local = p_end_time_local,
      duration_minutes = p_duration_minutes,
      window_bills = p_window_bills,
      whole_day_bills = p_whole_day_bills,
      exclusion_reason = p_exclusion_reason,
      notes = coalesce(trim(p_notes), ''),
      revision = v_existing.revision + 1,
      updated_by = v_user_id
    where id = v_existing.id
    returning * into v_saved;

    insert into public.window_bill_count_history (
      bill_count_id, outlet_id, revision,
      previous_window_bills, new_window_bills,
      previous_whole_day_bills, new_whole_day_bills,
      previous_exclusion_reason, new_exclusion_reason,
      reason, actor_id
    ) values (
      v_saved.id, p_outlet_id, v_saved.revision,
      v_existing.window_bills, p_window_bills,
      v_existing.whole_day_bills, p_whole_day_bills,
      v_existing.exclusion_reason, p_exclusion_reason,
      coalesce(nullif(trim(p_reason), ''), 'Owner correction'), v_user_id
    );
  else
    insert into public.window_bill_counts (
      outlet_id, campaign_version_id, window_date, window_kind,
      start_time_local, end_time_local, duration_minutes,
      window_bills, whole_day_bills, exclusion_reason, notes,
      revision, updated_by
    ) values (
      p_outlet_id, p_campaign_version_id, p_window_date, p_window_kind,
      p_start_time_local, p_end_time_local, p_duration_minutes,
      p_window_bills, p_whole_day_bills, p_exclusion_reason, coalesce(trim(p_notes), ''),
      1, v_user_id
    )
    returning * into v_saved;

    insert into public.window_bill_count_history (
      bill_count_id, outlet_id, revision,
      previous_window_bills, new_window_bills,
      previous_whole_day_bills, new_whole_day_bills,
      previous_exclusion_reason, new_exclusion_reason,
      reason, actor_id
    ) values (
      v_saved.id, p_outlet_id, 1,
      null, p_window_bills,
      null, p_whole_day_bills,
      null, p_exclusion_reason,
      coalesce(nullif(trim(p_reason), ''), 'Initial owner entry'), v_user_id
    );
  end if;

  return v_saved;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Server-only Atomic Weekly Report Upsert (idempotent against concurrent runs)
-- ---------------------------------------------------------------------------

create or replace function public.upsert_weekly_report_atomic(
  p_payload jsonb
)
returns public.weekly_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_outlet_id uuid := (p_payload->>'outletId')::uuid;
  v_week_start date := (p_payload->>'weekStartDate')::date;
  v_week_end date := (p_payload->>'weekEndDate')::date;
  v_cutoff timestamptz := (p_payload->>'cutoffAt')::timestamptz;
  v_existing public.weekly_reports;
  v_saved public.weekly_reports;
  v_reason text := coalesce(nullif(trim(p_payload->>'revisionReason'), ''), 'Scheduled generation');
  v_force_revision boolean := coalesce((p_payload->>'forceRevision')::boolean, false);
begin
  perform pg_advisory_xact_lock(hashtextextended(v_outlet_id::text || ':' || v_week_start::text, 4));

  select * into v_existing
  from public.weekly_reports
  where outlet_id = v_outlet_id and week_start_date = v_week_start
  for update;

  if found then
    -- Idempotent check: concurrent or duplicate trigger with identical figures returns existing row.
    if not v_force_revision
       and v_existing.status = (p_payload->>'status')
       and v_existing.opening_outstanding = (p_payload->>'openingOutstanding')::integer
       and v_existing.issued_count = (p_payload->>'issuedCount')::integer
       and v_existing.redeemed_count = (p_payload->>'redeemedCount')::integer
       and v_existing.expired_count = (p_payload->>'expiredCount')::integer
       and v_existing.correction_net_outstanding = (p_payload->>'correctionNetOutstanding')::integer
       and v_existing.closing_outstanding = (p_payload->>'closingOutstanding')::integer
       and v_existing.weekly_reward_spend_paise = (p_payload->>'weeklyRewardSpendPaise')::bigint
       and v_existing.comparison_summary = coalesce(p_payload->'comparisonSummary', '{}'::jsonb)
       and v_existing.period_summaries = coalesce(p_payload->'periodSummaries', '[]'::jsonb)
    then
      return v_existing;
    end if;

    update public.weekly_reports
    set
      cutoff_at = v_cutoff,
      status = p_payload->>'status',
      calculation_version = coalesce(p_payload->>'calculationVersion', 'p4.v1'),
      revision = v_existing.revision + 1,
      is_partial = coalesce((p_payload->>'isPartial')::boolean, false),
      has_incomplete_cohort = coalesce((p_payload->>'hasIncompleteCohort')::boolean, false),
      opening_outstanding = (p_payload->>'openingOutstanding')::integer,
      issued_count = (p_payload->>'issuedCount')::integer,
      redeemed_count = (p_payload->>'redeemedCount')::integer,
      expired_count = (p_payload->>'expiredCount')::integer,
      correction_net_outstanding = (p_payload->>'correctionNetOutstanding')::integer,
      closing_outstanding = (p_payload->>'closingOutstanding')::integer,
      weekly_reward_spend_paise = (p_payload->>'weeklyRewardSpendPaise')::bigint,
      weekly_issued_reserve_paise = coalesce((p_payload->>'weeklyIssuedReservePaise')::bigint, 0),
      weekly_expired_release_paise = coalesce((p_payload->>'weeklyExpiredReleasePaise')::bigint, 0),
      cohort_issued_count = coalesce((p_payload->>'cohortIssuedCount')::integer, 0),
      cohort_redeemed_count = coalesce((p_payload->>'cohortRedeemedCount')::integer, 0),
      cohort_expired_count = coalesce((p_payload->>'cohortExpiredCount')::integer, 0),
      cohort_outstanding_count = coalesce((p_payload->>'cohortOutstandingCount')::integer, 0),
      period_summaries = coalesce(p_payload->'periodSummaries', '[]'::jsonb),
      correction_events = coalesce(p_payload->'correctionEvents', '[]'::jsonb),
      comparison_summary = coalesce(p_payload->'comparisonSummary', '{}'::jsonb),
      economics_summary = coalesce(p_payload->'economicsSummary', '{}'::jsonb),
      recommendation = coalesce(p_payload->'recommendation', '{}'::jsonb),
      source_refs = coalesce(p_payload->'sourceRefs', '{}'::jsonb),
      takeaway_text = coalesce(p_payload->>'takeawayText', ''),
      diagnostic_note = p_payload->>'diagnosticNote',
      revision_reason = v_reason,
      revised_at = now()
    where id = v_existing.id
    returning * into v_saved;
  else
    insert into public.weekly_reports (
      outlet_id, week_start_date, week_end_date, cutoff_at,
      status, calculation_version, revision, delivery_status,
      is_partial, has_incomplete_cohort,
      opening_outstanding, issued_count, redeemed_count, expired_count,
      correction_net_outstanding, closing_outstanding,
      weekly_reward_spend_paise, weekly_issued_reserve_paise, weekly_expired_release_paise,
      cohort_issued_count, cohort_redeemed_count, cohort_expired_count, cohort_outstanding_count,
      period_summaries, correction_events, comparison_summary, economics_summary,
      recommendation, source_refs, takeaway_text, diagnostic_note, revision_reason
    ) values (
      v_outlet_id, v_week_start, v_week_end, v_cutoff,
      p_payload->>'status',
      coalesce(p_payload->>'calculationVersion', 'p4.v1'),
      1, 'in_app_ready',
      coalesce((p_payload->>'isPartial')::boolean, false),
      coalesce((p_payload->>'hasIncompleteCohort')::boolean, false),
      (p_payload->>'openingOutstanding')::integer,
      (p_payload->>'issuedCount')::integer,
      (p_payload->>'redeemedCount')::integer,
      (p_payload->>'expiredCount')::integer,
      (p_payload->>'correctionNetOutstanding')::integer,
      (p_payload->>'closingOutstanding')::integer,
      (p_payload->>'weeklyRewardSpendPaise')::bigint,
      coalesce((p_payload->>'weeklyIssuedReservePaise')::bigint, 0),
      coalesce((p_payload->>'weeklyExpiredReleasePaise')::bigint, 0),
      coalesce((p_payload->>'cohortIssuedCount')::integer, 0),
      coalesce((p_payload->>'cohortRedeemedCount')::integer, 0),
      coalesce((p_payload->>'cohortExpiredCount')::integer, 0),
      coalesce((p_payload->>'cohortOutstandingCount')::integer, 0),
      coalesce(p_payload->'periodSummaries', '[]'::jsonb),
      coalesce(p_payload->'correctionEvents', '[]'::jsonb),
      coalesce(p_payload->'comparisonSummary', '{}'::jsonb),
      coalesce(p_payload->'economicsSummary', '{}'::jsonb),
      coalesce(p_payload->'recommendation', '{}'::jsonb),
      coalesce(p_payload->'sourceRefs', '{}'::jsonb),
      coalesce(p_payload->>'takeawayText', ''),
      p_payload->>'diagnosticNote',
      v_reason
    )
    returning * into v_saved;
  end if;

  insert into public.weekly_report_revisions (
    report_id, outlet_id, revision, status, reason, snapshot
  ) values (
    v_saved.id, v_outlet_id, v_saved.revision, v_saved.status, v_reason, to_jsonb(v_saved)
  );

  return v_saved;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Row-Level Security & Least-Privilege Grants (OWNER-ONLY!)
-- ---------------------------------------------------------------------------

alter table public.weekly_reports enable row level security;
alter table public.weekly_report_revisions enable row level security;
alter table public.window_bill_counts enable row level security;
alter table public.window_bill_count_history enable row level security;
alter table public.report_job_runs enable row level security;

revoke all on table public.weekly_reports from public, anon, authenticated;
revoke all on table public.weekly_report_revisions from public, anon, authenticated;
revoke all on table public.window_bill_counts from public, anon, authenticated;
revoke all on table public.window_bill_count_history from public, anon, authenticated;
revoke all on table public.report_job_runs from public, anon, authenticated;

grant select on table public.weekly_reports to authenticated;
grant select on table public.weekly_report_revisions to authenticated;
grant select on table public.window_bill_counts to authenticated;
grant select on table public.window_bill_count_history to authenticated;

drop policy if exists weekly_reports_owner_select on public.weekly_reports;
create policy weekly_reports_owner_select
  on public.weekly_reports for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists weekly_report_revisions_owner_select on public.weekly_report_revisions;
create policy weekly_report_revisions_owner_select
  on public.weekly_report_revisions for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists window_bill_counts_owner_select on public.window_bill_counts;
create policy window_bill_counts_owner_select
  on public.window_bill_counts for select to authenticated
  using (public.is_outlet_owner(outlet_id));

drop policy if exists window_bill_count_history_owner_select on public.window_bill_count_history;
create policy window_bill_count_history_owner_select
  on public.window_bill_count_history for select to authenticated
  using (public.is_outlet_owner(outlet_id));

-- Lock down RPC execution
revoke all on function public.upsert_window_bill_count(uuid, date, text, text, text, integer, integer, integer, text, text, text, uuid) from public, anon;
revoke all on function public.upsert_weekly_report_atomic(jsonb) from public, anon, authenticated;
grant execute on function public.upsert_window_bill_count(uuid, date, text, text, text, integer, integer, integer, text, text, text, uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on table public.weekly_reports to service_role;
    grant all on table public.weekly_report_revisions to service_role;
    grant all on table public.window_bill_counts to service_role;
    grant all on table public.window_bill_count_history to service_role;
    grant all on table public.report_job_runs to service_role;
    grant execute on all functions in schema public to service_role;
  end if;
end $$;
