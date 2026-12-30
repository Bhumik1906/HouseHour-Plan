# HouseHour Phase 2 — Migration & Recovery Notes (`v0.2.0`)

**Baseline commit:** `8f41ddd040eea1a9da45f690442fdfbeb6150869` (`phase-1-foundation`)  
**Working branch:** `phase-2-budget`  
**Additive migration:** `supabase/migrations/202612300002_phase2_budget.sql`

## What the migration adds

1. `public.outlets.entitled_plan` (`'unconfirmed' | 'automate' | 'studio' | 'campaign_partner'`, default `'unconfirmed'`). Not writable by authenticated owners.
2. `public.funding_periods` — one authoritative budget per outlet & non-overlapping 30-day `Asia/Kolkata` date window (`end_date = start_date + 29`), enforcing `budget_cap_paise >= spent_paise + reserved_paise`.
3. `public.campaigns` — one recurring campaign per outlet (`unique (outlet_id)`).
4. `public.campaign_versions` — editable draft (`is_draft = true`, unique per campaign, optimistic `revision` integer) plus immutable approved/superseded versions enforced by database trigger `protect_approved_campaign_version()`.
5. `public.campaign_commitments` — historical commitments (empty for fresh outlets). Protects original unit costs and prevents retroactive removal of committed dates.
6. `public.campaign_history` — concise audit log of saves, approvals, pauses, resumes, and cap updates.
7. Atomic owner-only RPCs (`save_campaign_draft`, `approve_campaign_draft`, `pause_campaign`, `resume_campaign`, `update_funding_cap`) and staff-safe reader `get_staff_approved_offer`.

## Controlled package assignment (isolated test/preview outlets)

Never add a payment flow or let owners self-assign packages. Admin assigns an eligible package directly via SQL / service role:

```sql
update public.outlets
set entitled_plan = 'automate' -- or 'campaign_partner' | 'studio'
where id = '<OUTLET_UUID>';
```

## Rollback / forward-recovery strategy

- Phase 2 migration is strictly additive over Phase 1 (`0001_phase1_foundation.sql` tables & rows are untouched except the nullable-free defaulted column `outlets.entitled_plan`).
- Prefer **forward-fix migrations** over dropping tables once any approved offer or commitment exists.
- In an isolated empty test environment, if rollback is needed before real data exists, drop the five new tables (`campaign_history`, `campaign_commitments`, `campaign_versions`, `campaigns`, `funding_periods`), drop the new RPC functions, and drop `outlets.entitled_plan`.

## Exact setup & test commands

```bash
npm run lint
npm run typecheck
npm run test            # Unit + template + real PostgreSQL RLS & budget tests (PGlite)
npm run build
npx playwright test     # Responsive, keyboard, zoom, demo, pricing, pilot & auth-guard checks
```
