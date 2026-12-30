# HouseHour — Expiry Reconciliation & Operations

- **Authoritative enforcement:** `redeem_return_pass()` checks exact server time against `ist_window_start` (inclusive) and `ist_window_end` (exclusive) in `Asia/Kolkata`. Even if background reconciliation is delayed, an expired pass can **never** be redeemed past `17:00:00 IST`.
- **Idempotent release:** `public.reconcile_expired_passes(p_server_now)` expires unclaimed invitations (zero balance effect) and converts expired active passes to `'expired'`, releasing each `reserved` commitment back to `available` **exactly once**.
- **Preview / Production run:** Trigger `POST /api/internal/reconcile-expiry` with header `x-reconcile-secret: <RECONCILE_SECRET>` from a scheduled job or operator script. Never expose this endpoint publicly.
