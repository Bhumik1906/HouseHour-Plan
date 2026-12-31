# HouseHour — See You Wednesday Release Checklist

Branch: `design/see-you-wednesday`  
Target repository: `https://github.com/Bhumik1906/HouseHour-Plan`  
Target production domain: `https://househour.vercel.app`

## Acceptance Conditions

- [x] **1. Branded opening animation (local)**: 1.12 s SVG/CSS intro (hard-capped at 1.3 s) plays on fresh direct visit with normal motion, sweeps clock hand 2→5 pm, matches saucer rim, reveals table light & pass; skips on reload/Back/deep links/reduced motion/Save-Data/user interaction; footer `Replay intro` works; fail-open with JS disabled.
  - Artifacts: `artifacts/see-you-wednesday/videos/intro-desktop-1440x900.webm`, `intro-mobile-390x844.webm`, `intro-frame-000ms-ring.png`, `intro-frame-300ms-sweep.png`, `intro-frame-650ms-handoff.png`, `intro-frame-1100ms-settle.png`.
- [x] **2. Recognisably different hero (390 & 1440 px)**: Full-bleed worn oak café table photography in golden afternoon light, cold coffee glass, saucer, coffee ring, reaching hand, `See you Wednesday.` with burnt-orange period, and separate tactile paper return pass — zero split dark-green hero, zero floating cup, zero renderer control cluster.
  - Artifacts: `artifacts/see-you-wednesday/hero-1440x900.png`, `hero-1363x936.png`, `hero-1280x720.png`, `hero-390x844.png`, `home-390x844-full.png`.
- [x] **3. Five reported defects fixed with regression tests**:
  - Defect A (`See pass` opened Owner): Fixed — routes to `/?view=guest#interactive-demo`, opens Guest view, preserves used/expired state during same scenario.
  - Defect B (Static `Wednesday, 2:40 pm` heading): Fixed — dynamic heading follows scenario clock (`Monday, 4:15 pm`, `Monday, 4:16 pm`, `Wednesday, 2:40 pm`, `Wednesday, 2:41 pm`, `Wednesday, 5:00 pm`).
  - Defect C (Duplicate spent/reserved/available totals): Fixed — single authoritative ledger breakdown in Owner summary.
  - Defect D (`Try a Wednesday` destination mismatch): Fixed — both header and hero links use canonical `/#interactive-demo` and default to Owner; role switches sync `?view=` for refresh persistence.
  - Defect E (Engineering commentary in UI): Fixed — removed `A separate walkthrough` and `Zero double deduction`; natural café voice throughout.

## Verification Results (Local Production Build)

| Check | Result |
|-------|--------|
| `npm run lint` | PASS (0 errors, 0 warnings) |
| `npm run typecheck` | PASS |
| `npm run test` | PASS (12 suites / 71 tests including PGlite RLS & race tests) |
| `npm run build` | PASS (31 routes, Turbopack) |
| `npx playwright test` | PASS (5 / 5 tests, 0 console errors, 320–1920 px zero overflow) |
| Cold-run desktop metrics (5 runs) | DCL 20–22 ms, Load 94–133 ms, CLS 0.0000, Transfer 975 KB (local) |

## Remote / Hosted Status (Pending Auth)

- [ ] GitHub push & PR: Requires user sign-in to the `github` plugin (`gh` unauthenticated in this session).
- [ ] Vercel Preview & Production promotion: Requires user sign-in to `vercel-plugin`.
- [ ] Hosted Supabase authenticated workspace smoke checks: Environment variables not configured locally (`.env*` absent).
- [ ] Physical two-phone camera scanning rehearsal: Requires physical test devices and protected HTTPS outlet.
