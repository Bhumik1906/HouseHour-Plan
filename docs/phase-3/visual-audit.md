# HouseHour Phase 3 — Visual Audit (Before vs After)

Inspected actual rendered screenshots of Phase 2 (`9643d88`) at `390px` and `1440px` before making structural edits:

| Route | Visible Problem (Before) | Effect on User | Phase 3 Structural Change |
|-------|--------------------------|----------------|---------------------------|
| `/` | Plain text-only stacked hero with small horizontal diagram; Newsreader/Inter lacked café menu warmth; didn't use Bhumik's uploaded HouseHour clock logo | Felt generic/technical rather than an independent Vadodara café partner | Split desktop hero (`max-w-[1180px]`) with **Fraunces** (italic *on Wednesday*), **DM Sans**, uploaded **HouseHour** wordmark (`mix-blend-multiply`), matching clock favicon, and original fine-line **Storefront SVG** (mobile keeps headline + CTA above illustration) |
| `/#studio` | Missing dedicated vertical Studio storyboard showcase; buried inside a dense 3-column box | Owners couldn't immediately picture the four Reels Editors A & B deliver | Added dedicated 4-column **9:16 editorial storyboard** section (*Cold coffees → Pass saving → Mini brownie → Return reminder*), zero fake play buttons |
| Header | 5 nav links including *Example* / *Wednesday demo* / *Owner sign-in* | Slightly cluttered mobile/desktop rhythm | Simplified to logo, **How it works**, **Studio**, **Pricing**, **Sign in**, **Request a pilot**; completely hidden on `/app/counter`, `/claim`, and `/pass` |
| `/app` | Scattered bordered boxes, no visual budget bar, no counter entry point | Hard for a busy owner to judge money left and today's window at a glance | Two-column owner overview: concise **offer summary** left, single **labelled Budget Bar** right (spent, reserved, available, capacity); clearly separates *"Valid for existing passes now"* vs *"Next return date for a pass issued today"* |
| `/app/counter`, `/claim`, `/pass` | Did not exist yet | No real counter issuance or guest pass experience | Added focused mobile-first **Counter Desk** (`Issue pass`, rear-camera QR + manual fallback, atomic redemption) and deep-green perforated **Guest Return Pass Ticket** with `.ics` reminder |
