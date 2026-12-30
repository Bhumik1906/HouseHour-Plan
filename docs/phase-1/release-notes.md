# HouseHour Phase 1 Release Notes (`v0.1.0`)

**Branch:** `phase-1-foundation`  
**Scope:** Phase 1 ONLY — validate the offer and establish authenticated outlet access.  
**Production status:** Unchanged (Phase 1 is released strictly as a protected Vercel Preview; never promoted to production).

## Real vs simulated in `v0.1.0`

### Real functions
- Public offer overview (`/`), single-source-of-truth proposed pricing (`/#pricing`, integer paise formatted in `en-IN`), practical FAQs and role clarity.
- Server-validated, normalized, rate-limited, idempotent pilot enquiry submission (`POST /api/pilot`) writing to restricted `public.pilot_enquiries` (server-only `service_role`; zero public read/list exposure).
- Private admin CLI retrieval (`scripts/list-enquiries.mjs`).
- Real managed authentication sign-in, callback code exchange, session refresh (`src/proxy.ts`), and sign-out (`/auth/sign-out`) backed by Supabase Auth.
- Atomic, idempotent owner outlet creation (`public.create_outlet_for_owner` RPC) and owner-only settings updates (`PATCH /api/outlets/[id]`).
- Read-only staff assigned-café view and counter walkthrough.
- PostgreSQL Row-Level Security (RLS) and least-privilege column/function grants enforcing strict cross-outlet isolation and preventing role escalation.

### Explicitly simulated (not live)
- Five-step Wednesday demo (`/demo`) with two fictional cafés, fixed January 2027 dates, simulated perspective switcher, simulated clock, non-scannable pass graphic, and static ₹1,200 / ₹20 / ₹1,180 budget lifecycle.
- No live campaign editor, live pass issuance, QR scanning, reward reservation ledger, weekly report scheduler, or guest messaging.

## Pilot targets vs actual results

- Target owner interviews: `10` (actual completed: `0` — guide prepared in `docs/phase-1/owner-interview.md`).
- Prospect template rows: `30` (actual rows: `30` empty numbered rows in `docs/phase-1/prospects.csv`).
- Reel briefs: `4` (Editor A: Reels 1 & 3; Editor B: Reels 2 & 4 in `docs/phase-1/four-reel-brief.md`).
- Revenue/billing enabled: `No`.

## Verification log

Local verification completed on `phase-1-foundation` (2026-12-30):
- `npm run lint`: PASS (`eslint .`, 0 errors, 0 warnings)
- `npm run typecheck`: PASS (`tsc --noEmit`, 0 errors)
- `npm run test`: PASS (4/4 test files, 25/25 tests — includes 6 real PostgreSQL RLS isolation tests executing `supabase/migrations/202612300001_phase1_foundation.sql` in PGlite)
- `npm run build`: PASS (Next.js 16.5.3 Turbopack production build)
- `npx playwright test`: PASS (3/3 tests — Home, pricing preselection, client validation, 5-step Wednesday demo, café switch, simulated time, used/expired outcomes, restart, unauthenticated `/app` redirect, 360/390/768/1440px overflow check, keyboard Tab focus, reduced motion, 200% zoom emulation, 0 console errors)

Pending before push/tag:
- Vercel sign-in and verification of linked project, team, and Preview branch mapping (cannot risk first push to an empty GitHub repo publishing to production).
- Isolated Preview Supabase project credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and migration execution.
- Live deployed Preview checks and annotated `v0.1.0` tag.

Screenshots are preserved outside the committed repo under the release artifact evidence directory.
