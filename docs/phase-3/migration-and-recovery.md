# HouseHour Phase 3 — Migration & Recovery Notes (`v0.3.0`)

**Baseline:** `phase-2-budget` (`9643d880652898cb4d62d55b123152f126a85567`)  
**Working branch:** `phase-3-passes`  
**Additive migration:** `supabase/migrations/202612300003_phase3_passes.sql`

## New tables & RPCs
- `public.pass_invitations` (90s TTL single-use claim invitations; hashed tokens only; zero balance effect)
- `public.return_passes` (separate hashed `guest_access_token_hash`, `redeem_token_hash`, `manual_redeem_code_hash`; immutable approved snapshot)
- `public.accounting_corrections` (owner-only append-only correction log distinguishing note correction vs returning funds)
- Atomic RPCs: `issue_pass_invitation`, `cancel_pass_invitation`, `claim_pass_invitation`, `redeem_return_pass`, `reconcile_expired_passes`, `record_owner_correction`

## Rollback / Forward recovery
- Strictly additive over Phases 1 and 2; existing tables are untouched.
- Prefer forward-fix migrations once any real pass or correction exists.
- Required extra env var for scheduled reconciliation: `RECONCILE_SECRET` (server-only, never committed).
