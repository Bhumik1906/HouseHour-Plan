# HouseHour — Recovery, Rollback & Operations Guide

## 1. Migration Order (Isolated DB First → Production Only When Approved)
1. `supabase/migrations/202612300001_phase1_foundation.sql`
2. `supabase/migrations/202612300002_phase2_budget.sql`
3. `supabase/migrations/202612300003_phase3_passes.sql`
4. `supabase/migrations/202612310004_phase4_reports.sql`

All migrations are **additive**. Do not run destructive resets or truncations against live data.

## 2. Application Rollback (Vercel)
- Reverting a deployment in Vercel (Instant Rollback) restores the **application code only** — it does **not** revert database schema or rows.
- Before any live merge, record the previous healthy deployment ID and keep all migrations backward-compatible.
- First-deployment fallback: pause the campaign or remove public operational access until the fix ships; outstanding issued passes retain their terms and remain protected in PostgreSQL.

## 3. Scheduled Jobs & Catch-Up
- **Weekly Reports:** `vercel.json` Cron `30 2 * * 1` (**Monday `02:30 UTC` = `08:00 IST`**) → `GET /api/internal/run-reports` (`Authorization: Bearer <CRON_SECRET>`).
  - Manual catch-up / Preview test: `POST /api/internal/run-reports` with `x-reports-job-secret: <REPORTS_JOB_SECRET>`.
- **Expiry Reconciliation:** `POST /api/internal/reconcile-expiry` with `x-reconcile-secret: <RECONCILE_SECRET>`. Note: `redeem_return_pass()` enforces expiry by server IST time even if reconciliation runs late.
- **Commercial Hosting Note:** Vercel **Hobby** plan Terms of Service restrict Hobby to personal, non-commercial use. Before running paid commercial café pilots on `househour.vercel.app`, upgrade to **Vercel Pro** (no upgrade performed automatically).

## 4. Backup & Restore Rehearsal
- Never test restores over live production data. Restore a provider snapshot into a separate isolated project, verify row counts (`outlets`, `funding_periods`, `return_passes`, `weekly_reports`), RLS policies, and balance sums (`spent + reserved <= cap`), and record measured recovery time.
- **Current status:** Hosted backup/restore rehearsal **PENDING** isolated Supabase project connection.

## 5. Escalation
- Critical regression (wrong outlet, double redemption, data exposure): pause campaign immediately (`pause_campaign`), preserve logs without secrets, roll back app deployment, fix forward, and rerun the full test matrix.
