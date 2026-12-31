# HouseHour Phase 4 — Deployment, Schedule & Recovery Notes (`v0.4.0`)

**Baseline:** `phase-3-passes` (`5c3d65a625646c1a349f09099fea810e4a71c8a5`)  
**Branch:** `phase-4-reports`  
**Additive migration:** `supabase/migrations/202612310004_phase4_reports.sql`

## Migration order (isolated database only)
1. `202612300001_phase1_foundation.sql`
2. `202612300002_phase2_budget.sql`
3. `202612300003_phase3_passes.sql`
4. `202612310004_phase4_reports.sql`

## Required environment variable names (values set privately — NEVER committed)
- `NEXT_PUBLIC_APP_ENV` (`local` | `test` | `preview`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only)*
- `RECONCILE_SECRET` *(server-only — `POST /api/internal/reconcile-expiry`)*
- `REPORTS_JOB_SECRET` *(server-only — `POST /api/internal/run-reports`)*
- `CRON_SECRET` *(optional Vercel Cron bearer auth on production when later authorised)*

## Schedule & catch-up
- `vercel.json` declares `30 2 * * 1` (**Monday `02:30 UTC` = `08:00 IST`**) targeting `/api/internal/run-reports`.
- **Important:** Vercel Cron runs on **Production only**, never on Preview deployments. On Preview or local dev, invoke manually via `POST /api/internal/run-reports` with header `x-reports-job-secret: <REPORTS_JOB_SECRET>` or `scripts/run-weekly-reports.mjs`.
- Batch runner isolates errors per outlet and logs counts only. Re-running the same week is **idempotent** (`unique (outlet_id, week_start_date)` + advisory lock in `upsert_weekly_report_atomic`).

## Recovery & rollback
- Migration is strictly additive; Phases 1–3 remain untouched.
- Prefer forward-fix migrations once any reports or bill counts exist.
- External email/WhatsApp delivery is **not enabled**; `delivery_status` accurately records `'in_app_ready'`.
