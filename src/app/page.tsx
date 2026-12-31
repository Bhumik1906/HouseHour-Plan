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
  "One recurring quiet-hour offer set up for your outlet",
  "Hard owner-approved spending limit and automatic expiry",
  "One-handed mobile counter screen for issuing and checking passes",
  "Browser-saved guest passes (no app, login, or phone number)",
  "Weekly summary comparing quiet hours across weeks",
] as const;

export default function HomePage() {
  return (
    <div className="w-full">
      {/* 1. Full-bleed photographic table hero + mandatory 1.1s opening animation */}
      <HeroSection />

      {/* 2. Interactive Wednesday example — instant Owner result, repaired 5 defects */}
      <V2InteractiveDemo embedded />

      {/* 3. Full-bleed 4-scene café table story leading into pricing */}
      <ThreeSceneStory />

      {/* 4. Itemised receipt offer & transparent service boundary */}
      <section
        id="pricing"
        className="w-full py-[64px] sm:py-[92px] bg-[var(--bg)] border-b border-[var(--border)] scroll-anchor"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[32px] lg:gap-[48px] items-start">
            {/* Left 5 cols: Editorial headline + single itemised café receipt */}
            <div className="lg:col-span-5 space-y-[20px]">
              <h2 className="font-display type-section font-normal text-[var(--ink)]">
                One quiet afternoon a week.
              </h2>
              <p className="text-[16px] sm:text-[17px] text-[var(--ink-muted)] leading-relaxed">
                Staff offer the pass after payment and confirm the qualifying order on return.
                HouseHour enforces your approved spending cap, tracks pass status, and records
                each redemption once. No automatic POS sync or guaranteed extra sales.
              </p>

              {/* Approved itemised receipt example */}
              <div className="relative rounded-[16px] border border-dashed border-[#BFA98B] hh-paper-card p-[22px] sm:p-[26px] space-y-[12px] shadow-[0_14px_30px_-22px_rgba(33,27,23,0.3)]">
                <div className="flex items-center justify-between gap-[8px]">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                    Example 30-day receipt
                  </p>
                  <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Sample figures
                  </span>
                </div>

                <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums">
                  <div className="py-[10px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">Automate · one outlet · 30 days</dt>
                    <dd className="font-semibold text-[var(--ink)]">
                      {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                    </dd>
                  </div>
                  <div className="py-[10px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">40 brownies at ₹20 each</dt>
                    <dd className="font-semibold text-[var(--ink)]">₹800</dd>
                  </div>
                  <div className="pt-[12px] flex justify-between gap-[12px] text-[16px]">
                    <dt className="font-semibold text-[var(--ink)]">
                      Example service fee plus rewards
                    </dt>
                    <dd className="font-bold text-[var(--accent)]">₹2,299</dd>
                  </div>
                </dl>

                <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed pt-[6px] border-t border-[var(--border)]">
                  Your café funds its own rewards. This illustration excludes staff and other
                  operating costs, and outstanding reservations are commitments — never spending.
                  With ₹250 staff cost (₹2,549 total) at ₹110 contribution per extra order before
                  rewards, 24 extra orders cover these stated costs.
                </p>
              </div>
            </div>

            {/* Right 7 cols: Lead Automate card + modest optional editing disclosure */}
            <div className="lg:col-span-7 space-y-[20px]">
              <div className="p-[28px] sm:p-[36px] rounded-[24px] border border-[var(--ink)] bg-[var(--surface-raised)] space-y-[24px]">
                <div className="flex flex-wrap items-baseline justify-between gap-[16px] pb-[20px] border-b border-[var(--border)]">
                  <div>
                    <h3 className="font-display text-[36px] sm:text-[44px] font-normal text-[var(--ink)] leading-none">
                      Automate
                    </h3>
                    <p className="text-[13px] text-[var(--ink-muted)] mt-[6px]">
                      One outlet · 30 days
                    </p>
                  </div>
                  <p className="font-display text-[44px] sm:text-[56px] font-normal leading-none tabular-nums text-[var(--ink)]">
                    {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                  </p>
                </div>

                <ul className="space-y-[12px] text-[15px] sm:text-[16px] text-[var(--ink)]">
                  {AUTOMATE_INCLUDES.map((item) => (
                    <li key={item} className="flex items-start gap-[12px] leading-snug">
                      <span aria-hidden="true" className="text-[var(--accent)] font-bold shrink-0">
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-[20px] border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-[14px]">
                  <Link
                    href="/pilot?plan=automate"
                    className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--accent)] text-[var(--bg)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] whitespace-nowrap"
                  >
                    Request a pilot
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="text-[13px] text-[var(--ink-muted)]">
                    No payment is taken when you enquire.
                  </p>
                </div>
              </div>

              {/* Modest optional video editing disclosure */}
              <details className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-soft)] px-[20px] py-[14px]">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-[12px] text-[14px] font-medium text-[var(--ink)] min-h-[38px]">
                  <span>Optional video editing (by enquiry)</span>
                  <span aria-hidden="true" className="text-[var(--accent)] text-[20px] leading-none">
                    +
                  </span>
                </summary>
                <div className="pt-[12px] pb-[4px] border-t border-[var(--border)] mt-[12px] space-y-[10px] text-[14px] text-[var(--ink-muted)]">
                  <p className="leading-relaxed">
                    Need help editing clips you film yourself? Add{" "}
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
        className="w-full py-[64px] sm:py-[80px] bg-[var(--surface-soft)] border-b border-[var(--border)] scroll-anchor"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-[32px] lg:gap-[48px]">
            <div className="md:col-span-4 space-y-[8px]">
              <h2 className="font-display text-[36px] sm:text-[42px] font-normal text-[var(--ink)] leading-[1.08]">
                Practical answers.
              </h2>
              <p className="text-[15px] text-[var(--ink-muted)]">
                Guest signup, counter time, spending limits, repeated scans, expiry, and reports.
              </p>
            </div>

            <div className="md:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {PRICING_FAQS.map((item) => (
                <details key={item.q} className="group py-[18px]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-[16px] text-[16px] font-medium text-[var(--ink)] min-h-[40px]">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--accent)] text-[22px] leading-none shrink-0 transition-transform duration-150 group-open:rotate-45"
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

      {/* 6. Quiet closing invitation */}
      <section className="w-full py-[64px] sm:py-[84px] bg-[var(--bg)]">
        <div className="hh-container flex flex-col md:flex-row md:items-center md:justify-between gap-[24px]">
          <div className="space-y-[6px]">
            <h2 className="font-display text-[34px] sm:text-[48px] font-normal text-[var(--ink)] leading-[1.06]">
              Which afternoon is usually quiet?
            </h2>
            <p className="text-[15px] text-[var(--ink-muted)]">
              Start with one afternoon, one reward, and a clear limit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-[12px] shrink-0">
            <Link
              href="/pilot?plan=automate"
              className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--accent)] text-[var(--bg)] text-[15px] font-semibold hover:bg-[var(--accent-hover)]"
            >
              Request a pilot
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/#interactive-demo"
              className="hh-press inline-flex items-center justify-center min-h-[52px] px-[22px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[15px] font-medium hover:bg-[var(--surface)]"
            >
              Try a Wednesday
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
