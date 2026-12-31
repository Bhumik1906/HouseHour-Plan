# HouseHour — `v1.0.0`

Turn quiet café hours into repeat visits with edited Reels, single-use return passes, capped reward budgets, and honest weekly owner reports.

- **Public site:** `https://househour.vercel.app` (verify live receipt for current deployment status)
- **Repository:** `https://github.com/Bhumik1906/HouseHour-Plan` (renamed from `ReVisit-Plan`, immutable ID `1518005490`)
- **Primary business timezone:** `Asia/Kolkata` (IST, UTC+05:30)

## Routes

| Route | Access | Purpose |
|-------|--------|---------|
| `/` | Public | Offer overview, split storefront hero, 3 steps, 4-frame Studio storyboard, pricing, FAQs |
| `/demo` | Public (simulated) | Fictional 5-step Wednesday demo (2 cafés, isolated state, zero live mutations) |
| `/pilot` | Public | Validated pilot enquiry form backed by restricted `pilot_enquiries` |
| `/sign-in` | Public | Managed Supabase Auth sign-in (`email + password`) |
| `/app` | Auth (Owner/Staff) | Owner overview (offer + labelled Budget Bar + report summary) / Staff counter entry |
| `/app/offer` | Auth (Owner only) | 3-decision offer editor, IST scheduler, integer-paise break-even, approvals, pause/resume |
| `/app/brief` | Auth (Owner only) | Non-financial copyable/printable Four-Reel editor brief |
| `/app/counter` | Auth (Owner/Staff) | Mobile-first Counter Desk (90s single-use issue QR, rear-camera scan, manual fallback) |
| `/app/reports` | Auth (Owner only) | Reconciled weekly reports, 30-day economics, aggregate bill comparison, revision history |
| `/claim/[token]` | Capability URL | Explicit guest confirmation (*Save my pass*; GET never reserves money) |
| `/pass/[id]` | Browser-stored | Perforated deep-green guest return pass ticket + `.ics` calendar reminder |

## Environment Variables (names only — never commit values)

- `NEXT_PUBLIC_APP_ENV` (`local` | `test` | `preview` | `production`)
- `NEXT_PUBLIC_SITE_URL` (`https://househour.vercel.app` in production)
- `NEXT_PUBLIC_BRAND_NAME` (defaults to `HouseHour`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only)*
- `RECONCILE_SECRET` *(server-only — `POST /api/internal/reconcile-expiry`)*
- `REPORTS_JOB_SECRET` *(server-only — `POST /api/internal/run-reports`)*
- `CRON_SECRET` *(server-only — Vercel Cron `Authorization: Bearer` header)*

## Migrations (run in exact order on an isolated database)

1. `supabase/migrations/202612300001_phase1_foundation.sql`
2. `supabase/migrations/202612300002_phase2_budget.sql`
3. `supabase/migrations/202612300003_phase3_passes.sql`
4. `supabase/migrations/202612310004_phase4_reports.sql`

## Verification Commands

```bash
npm ci
npm run lint
npm run typecheck
npm run test       # 11 suites / 66 tests (unit, templates, real PostgreSQL RLS & races via PGlite)
npm run build
npx playwright test
```

## Pilot Documentation

- Phase 1 templates: `docs/phase-1/`
- Phase 2 offer & budget notes: `docs/phase-2/`
- Phase 3 redesign, counter SOP & recovery: `docs/phase-3/`
- Phase 4 field dictionary, Fixture A & blank review template: `docs/phase-4/`
- Phase 5 pilot kit, 20-attempt sheet, scorecard & recovery guide: `docs/phase-5/`
