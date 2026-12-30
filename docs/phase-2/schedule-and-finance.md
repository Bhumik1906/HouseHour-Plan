# HouseHour Phase 2 — Schedule & Financial Conventions

## Schedule rules (`src/lib/schedule.ts`)

- **Authoritative time zone:** `Asia/Kolkata` (`UTC+05:30`, no DST). Café dates are never derived from the browser's local time zone.
- **Funded period length:** 30 local calendar days **inclusive** (`end_date = start_date + 29`), ending just before `00:00:00 IST` begins day 31.
- **Default offer window:** Wednesday, `14:00` inclusive to `17:00` exclusive IST (`13:59:59` closed, `14:00:00` open, `16:59:59` open, `17:00:00` closed).
- **Earn today vs return later:** A pass earned today points to a **strictly later** active date inside the funded period — even on Wednesday morning.
- **Comparison weeks:** Clearly marked and excluded from active eligibility. No offer is valid on a comparison date.
- **Rejections:** Invalid calendar dates, duplicate/conflicting classifications, reversed/zero-length/overnight windows, newly chosen past dates, and dates outside the funded period.

## Financial rules (`src/lib/finance.ts`)

- All amounts are stored and calculated as **integer paise** (`INR × 100`). No floating-point money math.
- Package fees applied **once per 30-day period**:
  - `Automate`: `₹1,499` (`149900` paise)
  - `Studio`: `₹2,500` (`250000` paise — editing only; cannot approve automated offers)
  - `Campaign Partner`: `₹3,999` (`399900` paise = `₹1,499` + `₹2,500`)
- Formulas:
  - `available = cap − reserved − spent`
  - `max_further_rewards = floor(max(0, available) ÷ proposed_unit_cost)`
  - `projected_reward_cost = original_committed + (further_forecast × proposed_unit_cost)`
  - `projected_total = fee + staff_expense + projected_reward_cost + extra_expense`
  - `additional_orders_needed = ceil(projected_total ÷ contribution_per_bill)`
  - `best_case_net = total_forecast_uses × contribution − projected_total`

## Test oracles (fixture values, never real customer data)

Inputs: `₹110` contribution, `₹20` reward, `₹250` staff expense, `₹1,200` cap, `₹0` extras.

| Package | Expected uses | Total cost | Extra orders needed |
|---------|---------------|------------|---------------------|
| Automate | 12 | `₹1,989` | `19` |
| Automate | 20 | `₹2,149` | `20` |
| Automate | 40 | `₹2,549` | `24` |
| Automate | 60 | `₹2,949` | `27` |
| Campaign Partner | 40 | `₹5,049` | `46` |

- Automate @ 40 uses: `“At least 24 of 40 orders would need to be extra.”`
- Campaign Partner @ 40 uses: `“Even if all 40 orders were extra, you would still be ₹649 short.”`
