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
  "One recurring quiet-hour return offer configured for your outlet",
  "Hard owner-set reward budget cap and automatic expiry rules",
  "Fast mobile staff counter for issuing and scanning passes",
  "Browser-saved guest passes (no app, account, or phone number)",
  "Automated weekly summary with matched-window comparisons",
] as const;

export default function HomePage() {
  return (
    <div className="w-full">
      {/* 1. V2 Dark Forest Hero & Sculptural 44-Rib Jade Cup */}
      <HeroSection />

      {/* 2. Unified Inline Demo: "One pass. Three views." */}
      <V2InteractiveDemo embedded />

      {/* 3. Three-Scene Sideways Scroll Story + Quiet Factual Marquee */}
      <ThreeSceneStory />

      {/* 4. Compact, Transparent Offer & Pilot Enquiry (Automate-first) */}
      <section
        id="pricing"
        className="w-full py-[64px] sm:py-[88px] lg:py-[96px] bg-[var(--bg)] border-b border-[var(--border)] scroll-mt-[24px]"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[32px] lg:gap-[48px] items-start">
            {/* Left 5 cols: Intro + honest terms */}
            <div className="lg:col-span-5 space-y-[20px]">
              <p className="text-[13px] font-semibold tracking-[0.06em] uppercase text-[var(--clay)]">
                Proposed pricing
              </p>
              <h2 className="font-display type-section font-normal text-[var(--ink)]">
                One clear monthly fee.
              </h2>
              <p className="text-[16px] sm:text-[18px] text-[var(--ink-muted)] leading-relaxed">
                Start with Automate for one quiet afternoon each week. Rewards are funded
                separately by your café inside the cap you approve. Submitting an enquiry never
                enrols you automatically.
              </p>

              <div className="pt-[16px] border-t border-[var(--border)] space-y-[8px] text-[14px] text-[var(--ink-muted)]">
                <p className="font-semibold text-[var(--ink)]">
                  Need help editing short promotional clips?
                </p>
                <p className="leading-relaxed">
                  Optional video editing is available by enquiry —{" "}
                  <strong className="text-[var(--ink)] tabular-nums">
                    Studio ({formatPaiseToINR(STUDIO_PRICE_PAISE)})
                  </strong>{" "}
                  or combined as{" "}
                  <strong className="text-[var(--ink)] tabular-nums">
                    Campaign Partner ({formatPaiseToINR(CAMPAIGN_PARTNER_PRICE_PAISE)})
                  </strong>{" "}
                  per outlet per 30 days. Renew either service independently.
                </p>
                <div className="flex flex-wrap gap-[16px] pt-[4px]">
                  <Link
                    href="/pilot?plan=studio"
                    className="text-[13px] font-semibold text-[var(--accent)] hover:underline underline-offset-4"
                  >
                    Enquire about Studio →
                  </Link>
                  <Link
                    href="/pilot?plan=campaign_partner"
                    className="text-[13px] font-semibold text-[var(--accent)] hover:underline underline-offset-4"
                  >
                    Campaign Partner →
                  </Link>
                </div>
              </div>
            </div>

            {/* Right 7 cols: Lead Automate Offer Card */}
            <div className="lg:col-span-7 p-[28px] sm:p-[40px] rounded-[24px] border border-[var(--ink)] bg-[var(--surface-raised)] space-y-[24px]">
              <div className="flex flex-wrap items-baseline justify-between gap-[16px] pb-[24px] border-b border-[var(--border)]">
                <div>
                  <span className="inline-block text-[12px] font-semibold text-[var(--clay)] mb-[6px]">
                    Proposed pilot fee · No live billing
                  </span>
                  <h3 className="font-display text-[36px] sm:text-[42px] font-normal text-[var(--ink)] leading-none">
                    Automate
                  </h3>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-display text-[44px] sm:text-[52px] font-normal leading-none tabular-nums text-[var(--ink)]">
                    {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                  </p>
                  <p className="text-[13px] text-[var(--ink-muted)] mt-[4px]">
                    per outlet / 30 days
                  </p>
                </div>
              </div>

              <ul className="space-y-[14px] text-[15px] sm:text-[16px] text-[var(--ink)]">
                {AUTOMATE_INCLUDES.map((item) => (
                  <li key={item} className="flex items-start gap-[12px] leading-snug">
                    <span
                      aria-hidden="true"
                      className="text-[var(--clay)] font-bold shrink-0 mt-[1px]"
                    >
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-[24px] border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[16px]">
                <p className="text-[13px] text-[var(--ink-muted)]">
                  Pass saving is always free for guests. Any future messaging costs are disclosed
                  before activation.
                </p>
                <Link
                  href="/pilot?plan=automate"
                  className="inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  Request a pilot
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. V2 FAQ */}
      <section
        id="faq"
        className="w-full py-[64px] sm:py-[88px] lg:py-[96px] bg-[var(--surface-soft)] border-b border-[var(--border)] scroll-mt-[24px]"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-[32px] lg:gap-[48px]">
            <div className="md:col-span-4 space-y-[12px]">
              <p className="text-[13px] font-semibold tracking-[0.06em] uppercase text-[var(--clay)]">
                FAQ
              </p>
              <h2 className="font-display text-[36px] sm:text-[44px] font-normal text-[var(--ink)] leading-[1.08]">
                Practical answers before you start.
              </h2>
              <p className="text-[15px] text-[var(--ink-muted)] leading-relaxed">
                Straight answers on counter effort, reward costs, guest privacy, and what the
                demo simulates.
              </p>
            </div>

            <div className="md:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {PRICING_FAQS.map((item) => (
                <details key={item.q} className="group py-[20px]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-[16px] text-[16px] sm:text-[17px] font-medium text-[var(--ink)] min-h-[40px]">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-[var(--clay)] text-[22px] leading-none shrink-0 transition-transform duration-150 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-[12px] text-[15px] text-[var(--ink-muted)] leading-relaxed pr-[24px]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Final Pilot Call to Action */}
      <section className="w-full py-[64px] sm:py-[88px] bg-[var(--bg)]">
        <div className="hh-container flex flex-col md:flex-row md:items-center md:justify-between gap-[24px]">
          <div className="max-w-[580px] space-y-[8px]">
            <h2 className="font-display text-[34px] sm:text-[46px] font-normal text-[var(--ink)] leading-[1.08]">
              Try one fictional Wednesday, then decide.
            </h2>
            <p className="text-[16px] text-[var(--ink-muted)]">
              No sign-in needed to explore the demo. No commitment when requesting a pilot.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-[12px] shrink-0">
            <Link
              href="/pilot?plan=automate"
              className="inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] transition-colors"
            >
              Request a pilot
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center justify-center min-h-[52px] px-[24px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[15px] font-medium hover:bg-[var(--surface)] transition-colors"
            >
              Open full demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
