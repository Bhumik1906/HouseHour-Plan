# HouseHour Phase 4 — Field Dictionary & Calculation Policy

| Field | Source | Label / Policy |
|-------|--------|----------------|
| `week_start_date` / `week_end_date` | `Asia/Kolkata` server clock | Completed Monday–Sunday week (`[Mon 00:00 IST, next Mon 00:00 IST)`) |
| `opening_outstanding` | `public.return_passes` | Passes claimed before week start and neither redeemed nor expired before week start |
| `issued_count` | `public.return_passes.claimed_at` | Successful guest claims only (displaying an invitation, refreshes, retries ≠ issues) |
| `redeemed_count` | `public.return_passes.redeemed_at` | Committed redemption timestamp inside the week |
| `expired_count` | `return_date + end_time_local IST` | Effective window end time — even if background reconciliation ran later |
| `correction_net_outstanding` | `public.accounting_corrections` | Explicit owner-only adjustments releasing active outstanding reservations |
| `closing_outstanding` | Reconciled | **Exact invariant:** `opening + issued − redeemed − expired + net_corrections` |
| `weekly_reward_spend_paise` | Original `return_passes.reward_cost_paise` | Estimated unit cost × passes redeemed in the week (never repriced retroactively) |
| `cohort_*` | Passes with `claimed_at` inside week | Kept **strictly separate** from weekly activity. Weekly redemptions ÷ weekly issues is **never** shown as conversion |
| `period_summaries` | `funding_periods` + `campaign_versions` | Separate entry per 30-day period; subscription/staff/extra fees counted **once per period** |
| `window_bills` / `whole_day_bills` | Owner-entered `window_bill_counts` | `NULL` = unknown (never coerced to `0`); `0` = confirmed zero bills; `whole_day >= window` |
| `comparison_summary` | `evaluateBillComparison()` | Equally weighted matched pairs; `< 2` usable pairs → **Insufficient evidence** |
| `delivery_status` | Actual evidence | `in_app_ready` for pilot; DB write never claims an email was sent |

## Correction policy
- Late corrections or bill updates create a **new revision** on the same logical weekly report (`unique (outlet_id, week_start_date)`), preserving prior snapshots in `weekly_report_revisions`.
- Reports whose closing equation fails are marked **`held_for_review`** with a clear diagnostic and no cross-outlet leakage.
