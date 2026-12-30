# HouseHour Phase 2 Release Notes (`v0.2.0`)

**Baseline commit:** `8f41ddd040eea1a9da45f690442fdfbeb6150869` (`phase-1-foundation`)  
**Branch:** `phase-2-budget`  
**Scope:** Phase 2 ONLY — set the offer, schedule, budget safeguards, approvals, pause/resume, version history, and non-financial Four-Reel editor brief.  
**Production status:** Unchanged.

## Real vs simulated in `v0.2.0`

### Real functionality
- Additive migration (`supabase/migrations/202612300002_phase2_budget.sql`) adding controlled `entitled_plan`, non-overlapping `funding_periods`, `campaigns`, immutable approved `campaign_versions`, `campaign_commitments`, `campaign_history`, atomic owner-only RPCs, and staff-safe operational terms reader.
- `Asia/Kolkata` 30-day calendar & strict window scheduler (`src/lib/schedule.ts`).
- Integer-paise financial calculation & budget protection engine (`src/lib/finance.ts`).
- Authenticated 3-decision owner offer flow (`/app/offer`), `/app` status card, and copyable/printable non-financial Four-Reel editor brief (`/app/brief`).
- Strict RLS separating owners A/B, restricting staff to approved operational terms only (zero drafts or financials), and keeping anonymous demo isolated.

### Explicitly excluded / simulated
- Public `/demo` remains isolated and clearly fictional.
- Zero live QR generation, guest claims, saved passes, scanning, redemption endpoints, scheduled reports, outbound messaging, or billing.

## Verification log (local, 2026-12-30)

- `npm run lint` (`eslint .`): PASS (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`): PASS (0 errors)
- `npm run test` (`vitest run`): PASS (7/7 test files, 48/48 tests):
  - `tests/templates/business-materials.test.ts` (4/4)
  - `tests/unit/schedule.test.ts` (8/8 — IST 30-day period, 4/6/13 Jan, same-day rule, 13:59:59/14:00:00/16:59:59/17:00:00 boundaries, UTC midnight rollover, invalid/conflict/overnight/zero-length/past dates, no-future-date error)
  - `tests/unit/finance.test.ts` (11/11 — all 5 oracle rows: ₹1,989/19, ₹2,149/20, ₹2,549/24, ₹2,949/27, ₹5,049/46; exact Automate 40 & Campaign Partner 40 ₹649 shortfall messages; zero uses; 1-paisa ceiling boundary; optional costs & editing comparison; original commitment preservation; rupee/count validation; 40 spent + 15 reserved budget ledger & cap floor; draft/paused editor brief privacy stamps)
  - `tests/unit/pricing-and-demo.test.ts` (8/8)
  - `tests/unit/pilot-validation.test.ts` (7/7)
  - `tests/db/rls-isolation.test.ts` (6/6 — Phase 1 PostgreSQL RLS via PGlite)
  - `tests/db/phase2-rls-and-budget.test.ts` (4/4 — entitled_plan lock, unconfirmed/studio approval blocks, optimistic locking, idempotent approval, pause/replace non-resume, staff operational-only RPC with zero financial columns, cross-outlet isolation, ₹1,099/₹1,100 cap floor, non-overlapping funding periods)
- `npm run build` (Next.js 16.5.3 Turbopack): PASS (all 19 routes including `/app/offer`, `/app/brief`, `/api/campaign/*`)
- `npx playwright test`: PASS (3/3 regression tests — Home, pricing preselection, client validation, 5-step demo, café switch, simulated clock, used/expired outcomes, restart, unauthenticated `/app` redirect, 360/390/768/1440px overflow check, keyboard Tab skip-link focus, reduced motion, 200% zoom emulation, 0 console errors)
- Device note: Headless Chromium viewport emulation only; no physical phone tested yet.

## Pending before push, Vercel Preview & `v0.2.0` tag

- Remote GitHub repo `Bhumik1906/HouseHour-Plan` is empty (`phase-1-foundation` and `v0.1.0` not pushed yet).
- No Vercel project is linked to `HouseHour-Plan` in `bhumik1906's projects` (`team_Pf7PRuN1tg7BTFfHsudtgDvK`).
- No isolated Preview Supabase environment is connected for live hosted auth/draft/approval/brief browser verification.
- Tag `v0.2.0` is withheld until remote push, protected Preview deploy, and live deployed smoke checks pass.
