# HouseHour Phase 3 Release Notes (`v0.3.0`)

**Baseline:** `phase-2-budget` (`9643d880652898cb4d62d55b123152f126a85567`)  
**Branch:** `phase-3-passes`  
**Scope:** Full visual redesign + real counter issuance, single-use claim invitations, saved guest return passes, atomic redemption, expiry reconciliation, and owner-only corrections.  
**Production status:** Unchanged.

## Visual & Product Changes
- Unified Paper (`#FAF9F3`), Ink (`#16372B`), Action Green (`#184937`), Soft Sage (`#E5ECDD`), Secondary (`#4B6158`), Dividers (`#C6D0C6`), and Clay (`#A24E29`) design system with **Fraunces** + **DM Sans** fonts.
- Integrated uploaded **HouseHour** clock-in-o wordmark (`public/images/househour-logo.jpg`) and matching clock-mark favicon (`src/app/icon.svg`).
- Split desktop hero with original fine-line **Storefront SVG**, 3 connected hairline steps, dedicated 4-frame **9:16 Studio** editorial showcase, simplified header, and redesigned owner overview with single labelled **Budget Bar**.
- Focused mobile-first **Counter Desk** (`/app/counter`) and deep-green perforated **Guest Return Pass Ticket** (`/claim/[token]`, `/pass/[id]`) with `.ics` calendar reminder.

## Verification Log (local, 2026-12-30)

- `npm run lint` (`eslint .`): PASS (0 errors, 0 warnings)
- `npm run typecheck` (`tsc --noEmit`): PASS (0 errors)
- `npm run test` (`vitest run`): PASS (9/9 test files, 55/55 tests — includes real QR encode/decode via `qrcode` + `jsqr`, `.ics` zero-token check, Phase 1 RLS, Phase 2 RLS & budget floor, and Phase 3 PostgreSQL transaction/race/reconciliation suite)
- `npm run build` (Next.js 16.5.3 Turbopack): PASS (27 routes compiled)
- `npx playwright test`: PASS (3/3 regression + logo-load + responsive `360`/`390`/`768`/`1440px` + keyboard focus + reduced motion + 200% zoom emulation, 0 console errors)
- Visual refinement pass: replaced initial `next/image` JPEG logo with tightly cropped transparent PNG (`1421x204`, `public/images/househour-logo.png`) and verified exact rendered dimensions (`174×25px` desktop, `139×20px` mobile).
- Local server: `http://127.0.0.1:3000` (smoke checked `/` `200`, `/demo` `200`, `/pilot` `200`, `/sign-in` `200`, `/claim/invalid` `200`, `/pass/missing` `200`, `/app` `307`, `/app/counter` `307`).

## Pending Before Remote Push, Vercel Preview & `v0.3.0` Tag

- Empty GitHub repo `Bhumik1906/HouseHour-Plan` (no branch pushed yet; awaiting safe default/production branch mapping).
- No Vercel project linked to `HouseHour-Plan` in `bhumik1906's projects` (`team_Pf7PRuN1tg7BTFfHsudtgDvK`).
- No isolated Preview Supabase credentials connected (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RECONCILE_SECRET`).
- Physical two-phone camera scanning rehearsal remains unverified (emulation and JS round-trip QR decode verified only).
