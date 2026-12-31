import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroSection } from "@/components/hero-section";
import { V2InteractiveDemo } from "@/components/v2-interactive-demo";
import { ThreeSceneStory } from "@/components/three-scene-story";
import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  PRICING_FAQS,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
} from "@/lib/pricing";

const AUTOMATE_INCLUDES = [
  "One recurring quiet-hour offer configured for your outlet",
  "Hard owner-set reward budget cap and automatic expiry",
  "Fast mobile staff counter for issuing and checking passes",
  "Browser-saved guest passes (no app, login, or phone number)",
  "Weekly summary with matched-window comparisons",
] as const;

export default function HomePage() {
  return (
    <div className="w-full">
      {/* 1. Forest Hero + Wide Tilted Fluted Jade Cup + Lower-Edge Ticket Handoff */}
      <HeroSection />

      {/* 2. Unified Inline Demo: instant Owner result above the fold */}
      <V2InteractiveDemo embedded />

      {/* 3. Real Sliding Single-Scene Story (no recycled marquee) */}
      <ThreeSceneStory />

      {/* 4. Transparent Offer & Café-Style Itemized Receipt */}
      <section
        id="pricing"
        className="w-full py-[64px] sm:py-[88px] bg-[var(--bg)] border-b border-[var(--border)] scroll-mt-[12px]"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[32px] lg:gap-[48px] items-start">
            {/* Left 5 cols: Headline + honest café receipt */}
            <div className="lg:col-span-5 space-y-[20px]">
              <h2 className="font-display type-section font-normal text-[var(--ink)]">
                One quiet afternoon a week.
              </h2>
              <p className="text-[16px] sm:text-[17px] text-[var(--ink-muted)] leading-relaxed">
                Automate · <strong className="text-[var(--ink)] tabular-nums">{formatPaiseToINR(AUTOMATE_PRICE_PAISE)}</strong> per outlet for 30 days. Your café funds its own rewards inside the cap you approve.
              </p>

              {/* Café-style itemized receipt */}
              <div className="rounded-[18px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] p-[20px] sm:p-[24px] space-y-[12px]">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Illustrative 30-day receipt
                </p>
                <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums">
                  <div className="py-[10px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">30-day service fee</dt>
                    <dd className="font-semibold text-[var(--ink)]">
                      {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                    </dd>
                  </div>
                  <div className="py-[10px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">40 rewards at ₹20</dt>
                    <dd className="font-semibold text-[var(--ink)]">₹800</dd>
                  </div>
                  <div className="pt-[12px] flex justify-between gap-[12px] text-[16px]">
                    <dt className="font-semibold text-[var(--ink)]">
                      Example service fee + rewards
                    </dt>
                    <dd className="font-bold text-[var(--accent)]">₹2,299</dd>
                  </div>
                </dl>
                <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed pt-[4px]">
                  Illustration excluding staff and other operating expenses. Reservations are never added to spending.
                </p>
              </div>
            </div>

            {/* Right 7 cols: Lead Automate Offer Card + understated optional editing disclosure */}
            <div className="lg:col-span-7 space-y-[20px]">
              <div className="p-[28px] sm:p-[36px] rounded-[24px] border border-[var(--ink)] bg-[var(--surface-raised)] space-y-[24px]">
                <div className="flex flex-wrap items-baseline justify-between gap-[16px] pb-[20px] border-b border-[var(--border)]">
                  <h3 className="font-display text-[36px] sm:text-[42px] font-normal text-[var(--ink)] leading-none">
                    Automate
                  </h3>
                  <div className="text-left sm:text-right">
                    <p className="font-display text-[44px] sm:text-[52px] font-normal leading-none tabular-nums text-[var(--ink)]">
                      {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                    </p>
                    <p className="text-[13px] text-[var(--ink-muted)] mt-[4px]">
                      per outlet / 30 days
                    </p>
                  </div>
                </div>

                <ul className="space-y-[12px] text-[15px] sm:text-[16px] text-[var(--ink)]">
                  {AUTOMATE_INCLUDES.map((item) => (
                    <li key={item} className="flex items-start gap-[12px] leading-snug">
                      <span aria-hidden="true" className="text-[var(--clay)] font-bold shrink-0">
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-[20px] border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-[14px]">
                  <Link
                    href="/pilot?plan=automate"
                    className="inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
                  >
                    Request a pilot
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="text-[13px] text-[var(--ink-muted)]">
                    No payment is taken when you enquire.
                  </p>
                </div>
              </div>

              {/* Optional video editing tucked behind one understated disclosure */}
              <details className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-soft)] px-[20px] py-[14px]">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-[12px] text-[14px] font-medium text-[var(--ink)] min-h-[36px]">
                  <span>Optional video editing (by enquiry)</span>
                  <span aria-hidden="true" className="text-[var(--clay)] text-[18px] leading-none">
                    +
                  </span>
                </summary>
                <div className="pt-[12px] pb-[4px] border-t border-[var(--border)] mt-[12px] space-y-[10px] text-[14px] text-[var(--ink-muted)]">
                  <p className="leading-relaxed">
                    Need help editing clips you film? Add{" "}
                    <strong className="text-[var(--ink)] tabular-nums">
                      Studio ({formatPaiseToINR(STUDIO_PRICE_PAISE)})
                    </strong>{" "}
                    or pair it with Automate as{" "}
                    <strong className="text-[var(--ink)] tabular-nums">
                      Campaign Partner ({formatPaiseToINR(CAMPAIGN_PARTNER_PRICE_PAISE)})
                    </strong>{" "}
                    per outlet for 30 days. Renew either service independently.
                  </p>
                  <div className="flex flex-wrap gap-[16px]">
                    <Link
                      href="/pilot?plan=studio"
                      className="font-semibold text-[var(--accent)] hover:underline underline-offset-4"
                    >
                      Enquire about Studio →
                    </Link>
                    <Link
                      href="/pilot?plan=campaign_partner"
                      className="font-semibold text-[var(--accent)] hover:underline underline-offset-4"
                    >
                      Enquire about Campaign Partner →
                    </Link>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Practical FAQ */}
      <section
        id="faq"
        className="w-full py-[64px] sm:py-[80px] bg-[var(--surface-soft)] border-b border-[var(--border)] scroll-mt-[12px]"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-[32px] lg:gap-[48px]">
            <div className="md:col-span-4 space-y-[8px]">
              <h2 className="font-display text-[36px] sm:text-[42px] font-normal text-[var(--ink)] leading-[1.08]">
                Practical answers.
              </h2>
              <p className="text-[15px] text-[var(--ink-muted)]">
                Counter effort, reward caps, guest privacy, and duplicate scans.
              </p>
            </div>

            <div className="md:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {PRICING_FAQS.map((item) => (
                <details key={item.q} className="group py-[18px]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-[16px] text-[16px] font-medium text-[var(--ink)] min-h-[40px]">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--clay)] text-[22px] leading-none shrink-0 transition-transform duration-150 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-[10px] text-[15px] text-[var(--ink-muted)] leading-relaxed pr-[24px]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Direct Closing Invitation */}
      <section className="w-full py-[64px] sm:py-[80px] bg-[var(--bg)]">
        <div className="hh-container flex flex-col md:flex-row md:items-center md:justify-between gap-[24px]">
          <h2 className="font-display text-[34px] sm:text-[46px] font-normal text-[var(--ink)] leading-[1.08]">
            Which afternoon would you start with?
          </h2>
          <div className="flex flex-wrap items-center gap-[12px] shrink-0">
            <Link
              href="/pilot?plan=automate"
              className="inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] transition-colors"
            >
              Request a pilot
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#interactive-demo"
              className="inline-flex items-center justify-center min-h-[52px] px-[22px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[15px] font-medium hover:bg-[var(--surface)] transition-colors"
            >
              Try a Wednesday
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
