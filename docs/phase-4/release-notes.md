# HouseHour Phase 4 Release Notes (`v0.4.0`)

**Baseline:** `phase-3-passes` (`5c3d65a625646c1a349f09099fea810e4a71c8a5`)  
**Branch:** `phase-4-reports`  
**Status:** Local implementation complete; remote release remains blocked on pending GitHub/Vercel/Supabase approvals (keeping `phase-3-passes` untouched and separate).  
**Production status:** Unchanged.

## What Phase 4 Adds
- Additive migration (`202612310004_phase4_reports.sql`): `weekly_reports`, `weekly_report_revisions`, `window_bill_counts`, `window_bill_count_history`, `report_job_runs`, owner-only RLS, and atomic idempotent RPCs.
- `Asia/Kolkata` Monday–Sunday reporting clock, activity/closing reconciliation, separate cohort tracking, cross-funding-period splits, and 30-day integer-paise economics (`src/lib/reports.ts`).
- Owner-entered aggregate bill counts, matched-window comparison (`< 2` pairs → *Insufficient evidence*), time-shifting warning, and transparent recommendation engine (`src/lib/bill-comparison.ts`).
- Idempotent per-outlet batch runner (`src/lib/report-job.ts`), protected invocation route (`POST /api/internal/run-reports`), local CLI (`scripts/run-weekly-reports.mjs`), and `vercel.json` schedule (`30 2 * * 1` = Mon `08:00 IST`).
- Authenticated owner Reports UI (`/app/reports`) + compact summary strip on `/app` (strictly hidden from staff, guests, and demo).
- Phase 4 docs under `docs/phase-4/` including field dictionary, Fixture A sample report, blank private renewal review template, and deployment/recovery notes.

## Verification Log (local, 2026-12-31)

- `npm run lint` (`eslint .`): PASS (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`): PASS (0 errors)
- `npm run test` (`vitest run`): PASS (`11/11` test files, `66/66` tests — includes Fixture A, Fixture B, Fixture C, cross-period fee isolation, Monday midnight / Sunday `-1s` boundaries, and real PostgreSQL Phase 1–4 RLS & idempotency tests via PGlite)
- `npm run build` (Next.js 16.5.3 Turbopack): PASS (`30` routes compiled)
- `npx playwright test`: PASS (`3/3` regression + responsive `360`/`390`/`768`/`1440px` + logo load + keyboard focus + reduced motion + 200% zoom emulation, 0 console errors)
- Local production server: `http://127.0.0.1:3000` (smoke checked `/` `200`, `/demo` `200`, `/pilot` `200`, `/sign-in` `200`, `/app` `307`, `/app/counter` `307`, `/app/reports` `307`, `POST /api/internal/run-reports` `401` without secret, `GET /api/reports` `503` without Supabase config).

## Remote Release Status

- **Status:** `LOCAL READY / REMOTE BLOCKED`
- Phase 3 release (`phase-3-passes`, `5c3d65a625646c1a349f09099fea810e4a71c8a5`) remains untouched and independent.
- Pending Bhumik's earlier setup approvals (minimal `main` branch on empty `HouseHour-Plan`, Preview-only Vercel project, isolated Preview Supabase project & private env vars).
- Automatic Vercel Cron (`30 2 * * 1` = Mon `08:00 IST`) runs on **Production only** — never tested on production; manual direct invocation path (`POST /api/internal/run-reports`) implemented and validated locally.
- External email/WhatsApp delivery is **not configured** (`delivery_status = 'in_app_ready'`).
- Physical two-phone QR scanning rehearsal remains **pending**.
