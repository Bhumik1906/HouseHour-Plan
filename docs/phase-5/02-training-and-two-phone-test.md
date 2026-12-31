# HouseHour — 5-Minute Shift-Lead Training & Two-Phone Test Sheet

**Status:** Physical two-phone camera rehearsal **PENDING** (complete on two real phones before live café traffic).

## 5-Minute Training Walkthrough
1. **Min 0–1:** Explain the boundary — watching a Reel never earns a reward; a pass starts only after a paid counter visit.
2. **Min 1–2:** Staff opens `/app/counter`, confirms a test bill, taps **Issue pass**, explains the 90s single-use QR & manual fallback `HH-XXX-XXX`.
3. **Min 2–3:** Guest scans with phone camera, taps **Save my pass**, closes tab, reopens saved pass from browser. Verify `.ics` reminder has no codes.
4. **Min 3–4:** Switch to a seeded **currently valid** test pass. Staff scans guest QR, reviews terms, confirms **once**, verifies **Redemption confirmed**.
5. **Min 4–5:** Trigger one **already used** scan, one **too early** scan, and one **camera denied → manual code** entry.

## Two-Phone Rehearsal Log (20 Attempts · Blank Template)
Target: **≤ 5 seconds** median from ready scanner to confirmed result.

| # | Direction | Light / Condition | Method (QR / Manual) | Result (Pass / Retry / Fail) | Seconds | Notes |
|---|-----------|-------------------|----------------------|------------------------------|---------|-------|
| 1 | Staff→Guest | Normal indoor | QR | | | |
| 2 | Staff→Guest | Dim corner | QR | | | |
| 3 | Staff→Guest | Screen glare | QR | | | |
| 4 | Staff→Guest | Camera denied | Manual | | | |
| 5 | Guest→Staff | Normal indoor | QR | | | |
| 6 | Guest→Staff | Dim corner | QR | | | |
| 7 | Guest→Staff | Screen glare | QR | | | |
| 8 | Guest→Staff | Low brightness | QR | | | |
| 9 | Guest→Staff | Camera denied | Manual | | | |
| 10 | Guest→Staff | Duplicate scan (must reject) | QR | | | |
| 11 | Staff→Guest | Normal indoor | QR | | | |
| 12 | Staff→Guest | Reissue (old code invalid) | QR | | | |
| 13 | Guest→Staff | Normal indoor | QR | | | |
| 14 | Guest→Staff | Tilted angle | QR | | | |
| 15 | Guest→Staff | Dropped signal retry | Manual | | | |
| 16 | Guest→Staff | Early pass (must reject) | QR | | | |
| 17 | Guest→Staff | Expired pass (must reject) | QR | | | |
| 18 | Guest→Staff | Normal indoor | QR | | | |
| 19 | Guest→Staff | Wrong outlet (must reject) | QR | | | |
| 20 | Guest→Staff | Normal indoor | QR | | | |

- **Successes / 20:** `___ / 20`
- **Failed scans / retries:** `___`
- **Median seconds (ready scanner → confirmed):** `___ s`
- **Real device models tested:** Phone A `________` · Phone B `________`
- **Signed off by Bhumik:** `________________  Date: __________`
