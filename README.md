# HouseHour — Phase 1 (`v0.1.0`)

Validate the offer and establish authenticated outlet access for independent cafés in Vadodara.

> **Scope notice:** This release implements **Phase 1 only**. Public offer pages, the private pilot enquiry store, and authenticated owner/staff outlet setup are real. The five-step Wednesday demo and reporting view are explicitly labelled client-side simulations. No billing, live campaigns, QR scanning, reward ledgers, or messaging integrations are enabled.

## Repository identifiers

- GitHub repository: `https://github.com/Bhumik1906/HouseHour-Plan` (renamed from `ReVisit-Plan`; GitHub redirects `Bhumik1906/ReVisit-Plan` here).
- Phase 1 branch: `phase-1-foundation`
- Release tag: `v0.1.0` (annotated, applied only after deployed preview verification)
- Public brand name: **HouseHour** (configurable via `NEXT_PUBLIC_BRAND_NAME`)

## Architecture & routes

| Route | Status | Purpose |
|-------|--------|---------|
| `/` | Live | Offer overview, Wednesday example, hairline diagram, role clarity, availability ledger |
| `/#pricing` | Live | Proposed per-outlet 30-day prices (`Automate ₹1,499`, `Studio ₹2,500`, `Campaign Partner ₹3,999`), FAQs |
| `/demo` | **Simulation** | Five-step fictional Wednesday walkthrough (2 cafés, perspectives, simulated clock, budget lifecycle) |
| `/pilot` | Live | Validated pilot enquiry form backed by restricted `public.pilot_enquiries` store |
| `/sign-in` | Live | Real Supabase Auth sign-in (`email + password`), no hard-coded credentials |
| `/auth/callback` | Live | PKCE code exchange handler with safe same-origin redirect validation |
| `/app` | Live | Protected owner outlet setup/settings or read-only staff counter walkthrough |
| `/app/outlets/[id]` | Live | RLS-scoped outlet detail page (returns 404 for non-members) |

## Environment variables (names only — never commit values)

Copy `.env.example` to `.env.local` for local development and set **Preview-only** values in Vercel:

- `NEXT_PUBLIC_APP_ENV` (`local` | `test` | `preview`)
- `NEXT_PUBLIC_SITE_URL` (optional in Preview; defaults to request origin)
- `NEXT_PUBLIC_BRAND_NAME` (defaults to `HouseHour`)
- `NEXT_PUBLIC_SUPABASE_URL` (isolated Supabase project URL)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public anon key — RLS enforced)
- `SUPABASE_SERVICE_ROLE_KEY` (**server-only** privileged key for `pilot_enquiries` writes and private CLI scripts)
- `PROVISION_OWNER_A_EMAIL` / `PROVISION_OWNER_A_PASSWORD`
- `PROVISION_STAFF_A_EMAIL` / `PROVISION_STAFF_A_PASSWORD`
- `PROVISION_OWNER_B_EMAIL` / `PROVISION_OWNER_B_PASSWORD`
- `PROVISION_STAFF_B_EMAIL` / `PROVISION_STAFF_B_PASSWORD`

## Database migrations

Apply `supabase/migrations/202612300001_phase1_foundation.sql` to each isolated Supabase project (via Supabase SQL Editor or `supabase db push`).

Tables created:
- `public.pilot_enquiries` — RLS enabled with **zero** policies for `anon` or `authenticated`. Accessible strictly via `service_role`.
- `public.outlets` — RLS enabled; `SELECT` for outlet members, `UPDATE` (safe columns only) for outlet owners. Creation happens atomically via `public.create_outlet_for_owner(...)`.
- `public.outlet_members` — RLS enabled; `SELECT` for self or outlet owner. Zero `INSERT`/`UPDATE`/`DELETE` policies for `anon`/`authenticated` (prevents self-promotion or role escalation).

## Provisioning isolated test roles

Never put test passwords in source code or public UI. Set the `PROVISION_*` variables in your local shell and run:

```bash
npm run roles:provision
```

This idempotently creates **Test Café A** (Owner A + Staff A) and **Test Café B** (Owner B + Staff B) inside your isolated test/preview Supabase project.

## Retrieving pilot enquiries privately

Enquiries are **never** exposed through a public page or API route. Bhumik retrieves them privately via the CLI script (or Supabase SQL Editor):

```bash
npm run enquiries:list -- --env preview
```

A database save **does not** send an email — the confirmation UI explicitly informs visitors of this.

## Verification commands

```bash
npm run lint
npm run typecheck
npm run test:unit   # Unit tests (pricing, pilot validation/handler, demo fixture, templates)
npm run test:db     # Real PostgreSQL RLS tests executing the exact migration via PGlite
npm run build
npm run test:e2e    # Playwright responsive, keyboard, zoom, console, and demo checks
```

## Phase 1 business materials (`docs/phase-1/`)

- `docs/phase-1/owner-interview.md` — 10-interview guide with neutral questions and blank note fields
- `docs/phase-1/prospects.csv` — 30 numbered empty rows for Alkapuri, Vadodara
- `docs/phase-1/four-reel-brief.md` — 4 editable Reel briefs (Editor A: 1 & 3; Editor B: 2 & 4)
- `docs/phase-1/footage-request.md` — raw clip checklist, framing, rights, handoff and approval
- `docs/phase-1/edit-tracker.csv` — 4 template rows with offer version and reapproval tracking
- `docs/phase-1/release-notes.md` — scope, targets vs actuals, and verification record

## Pilot targets vs actual results

| Metric | Phase 1 Target | Actual (as of `v0.1.0`) |
|--------|----------------|-------------------------|
| Owner interviews completed | 10 independent cafés | 0 (template ready) |
| Prospect list prepared | 30 empty rows (1 neighbourhood) | 30 empty rows ready |
| Reel briefs & tracker | 4 briefs (Editor A/B split) | 4 briefs + 4 tracker rows ready |
| Live paying pilots | Validation only (not billed in Phase 1) | 0 |
