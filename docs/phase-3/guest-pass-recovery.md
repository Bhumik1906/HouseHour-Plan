# HouseHour — Guest Pass Recovery & Privacy

- **Zero friction:** Saving a pass requires no app download, no phone number, no account, and no marketing consent.
- **How access works:** When a guest taps **Save my pass**, a durable `guestAccessToken` and a separate redemption credential are stored in that browser's `localStorage` (`househour_pass_<id>`). Raw tokens are never stored in the database — only SHA-256 hashes.
- **Reopening:** Closing the tab and reopening `/pass/<id>` on the same browser restores the pass and fetches live authoritative status (`Opens Wednesday`, `Valid now`, `Used`, or `Expired`) from `/api/pass/me`.
- **Clearing browser data / switching phones:** If the guest clears site data or switches browsers, that browser can no longer open the pass.
- **Calendar reminder (`.ics`):** Downloads cleanly with UTC timestamps converted from `Asia/Kolkata` and contains **zero** pass codes, tokens, or private URLs.
- **Honest measurement:** Shareable browser passes cannot establish unique customer counts.
