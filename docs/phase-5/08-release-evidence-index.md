# HouseHour — Phase 5 Release Evidence Index & Test Matrix (`v1.0.0`)

## Branch & Revision Traceability
- `phase-1-foundation`: `8f41ddd040eea1a9da45f690442fdfbeb6150869`
- `phase-2-budget`: `9643d880652898cb4d62d55b123152f126a85567`
- `phase-3-passes`: `5c3d65a625646c1a349f09099fea810e4a71c8a5`
- `phase-4-reports`: `6fceb3605743b16924ac676e494f8344dde8d676`
- `phase-5-pilot`: updated at commit/receipt time

## Traceable Test Matrix

| ID | Area | Environment | Expected | Status | Evidence |
|----|------|-------------|----------|--------|----------|
| T01 | Public Home, Hero, Storefront SVG, Logo | Local built app (Chromium) | Loads cleanly, logo `naturalWidth > 0`, exact headline | PASS | Playwright + screenshots |
| T02 | Responsive widths (`320`–`1920px`, 200% zoom) | Local built app (Chromium) | Zero horizontal overflow, skip-link focus, reduced motion | PASS | `tests/e2e/phase1-public.spec.ts` |
| T03 | Pricing single source of truth (`₹1,499`, `₹2,500`, `₹3,999`) | Unit + UI | Integer paise, exact breakdown, `?plan=` preselect | PASS | `tests/unit/pricing-and-demo.test.ts` |
| T04 | Pilot enquiry validation, dedupe, failure/retry | Unit | Saved once, 503 retry works, honeypot/rate-limit active | PASS | `tests/unit/pilot-validation.test.ts` |
| T05 | Phase 1 RLS (`pilot_enquiries`, cross-outlet, escalation) | Isolated PostgreSQL (PGlite) | Zero anon/owner/staff access to enquiries; strict isolation | PASS | `tests/db/rls-isolation.test.ts` |
| T06 | IST schedule & window boundaries (`13:59:59`–`17:00:00`) | Unit + DB | Only `14:00:00`–`16:59:59` open; strictly future return date | PASS | `tests/unit/schedule.test.ts` |
| T07 | Phase 2 financial oracles (`₹1,989`–`₹5,049`, `₹649` short) | Unit | Exact matches for all 5 rows & budget ledger | PASS | `tests/unit/finance.test.ts` |
| T08 | Phase 2 RLS, package gating, immutability, pause/resume | Isolated PostgreSQL (PGlite) | Studio blocked; cap floor enforced; no silent resume | PASS | `tests/db/phase2-rls-and-budget.test.ts` |
| T09 | Phase 3 QR encode/decode & `.ics` privacy | Unit | `qrcode`+`jsqr` round-trip; zero tokens in `.ics` | PASS | `tests/unit/passes.test.ts` |
| T10 | Phase 3 claim/redeem/expiry reconciliation (`₹800`/`₹300`→`₹820`/`₹360`/`₹20`) | Isolated PostgreSQL (PGlite) | Exact balances, idempotency, wrong-outlet/early/used rejected | PASS | `tests/db/phase3-passes-and-races.test.ts` |
| T11 | Phase 4 Fixture A/B/C economics & comparison | Unit | Exact weekly/period numbers, `+6`/`+20%`, time-shifting flag | PASS | `tests/unit/phase4-reports.test.ts` |
| T12 | Phase 4 RLS, duplicate reports, bill corrections | Isolated PostgreSQL (PGlite) | Single row `rev 1` → `rev 2`, staff/Owner B denied | PASS | `tests/db/phase4-rls-and-jobs.test.ts` |
| T13 | SEO (`robots.txt`, `sitemap.xml`, `og`, canonical, `error.tsx`) | Local built app | Private/demo/capability routes excluded from sitemap/robots | Verified after build | `src/app/sitemap.ts`, `robots.ts` |
| T14 | Hosted Supabase auth, live enquiry, live counter & report job | Production/Preview Supabase | End-to-end live DB persistence | PENDING | Requires isolated Supabase credentials |
| T15 | Scheduled Monday `08:00 IST` cron execution | Vercel Production | Observed automatic run | PENDING | Next run Monday `02:30 UTC` / `08:00 IST` after DB wired |
| T16 | Physical two-phone rear-camera QR rehearsal (20 attempts) | 2 real phones over HTTPS | ≤ 5s median confirmation | PENDING | Requires physical phones |
| T17 | Hosted backup/restore rehearsal | Isolated Supabase | Verified restore + row/balance check | PENDING | Requires Supabase project |
