import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroSection } from "@/components/hero-section";
import { V2InteractiveDemo } from "@/components/v2-interactive-demo";
import { ThreeSceneStory } from "@/components/three-scene-story";
import { ProductBenefits } from "@/components/product-benefits";
import { RoiCalculator } from "@/components/roi-calculator";
import { SolutionsSection } from "@/components/solutions-section";
import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  PRICING_FAQS,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
} from "@/lib/pricing";
import { CANONICAL_PRODUCTION_URL } from "@/lib/brand";

const PRICING_TIERS = [
  {
    slug: "automate",
    name: "Automate",
    pricePaise: AUTOMATE_PRICE_PAISE,
    subtitle: "Core pass & reward-budget platform",
    featured: true,
    items: [
      "One recurring quiet-hour offer configured per outlet",
      "Hard owner-approved spending limit and automatic IST expiry",
      "One-handed mobile counter screen (QR + backup code)",
      "Browser-saved guest passes — no app, login, or phone number",
      "Weekly matched-window owner report and pass history",
    ],
    note: "Best if your café films and edits its own promotional content.",
    cta: "Request Automate",
  },
  {
    slug: "studio",
    name: "Studio",
    pricePaise: STUDIO_PRICE_PAISE,
    subtitle: "Standalone video editing add-on",
    featured: false,
    items: [
      "Editing service from raw vertical clips your café supplies",
      "Offer dates and return terms aligned to your approved brief",
      "Delivered ready for you to post from your own account",
      "Available standalone — no software required",
    ],
    note: "Exact creative deliverables and turnaround are agreed during enquiry.",
    cta: "Enquire about Studio",
  },
  {
    slug: "campaign_partner",
    name: "Campaign Partner",
    pricePaise: CAMPAIGN_PARTNER_PRICE_PAISE,
    subtitle: "Automate (₹1,499) + Studio (₹2,500)",
    featured: false,
    items: [
      "Complete return-pass, budget, and reporting platform",
      "Paired with Studio video editing under one shared brief",
      "Renew Automate and Studio independently after 30 days",
    ],
    note: "Creative scope confirmed during enquiry. Café funds rewards separately.",
    cta: "Enquire about Partner",
  },
] as const;

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "HouseHour",
      url: CANONICAL_PRODUCTION_URL,
      description:
        "Return passes, capped reward budgets, and quiet-hour customer retention tools for independent cafés in Vadodara.",
      areaServed: {
        "@type": "City",
        name: "Vadodara",
      },
    },
    {
      "@type": "SoftwareApplication",
      name: "HouseHour",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: CANONICAL_PRODUCTION_URL,
      offers: {
        "@type": "Offer",
        price: "1499",
        priceCurrency: "INR",
        description: "Automate — one outlet, 30 days",
      },
    },
  ],
};

export default function HomePage() {
  return (
    <div className="w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* 1. Full-bleed photographic table hero + mandatory 1.1s opening animation */}
      <HeroSection />

      {/* 2. Interactive Wednesday example — Owner / Staff / Guest simulator */}
      <V2InteractiveDemo embedded />

      {/* 3. Single full-bleed 4-scene story (duplicate heading eliminated) */}
      <ThreeSceneStory />

      {/* 4. Product capabilities & counter reliability */}
      <ProductBenefits />

      {/* 5. Live interactive ROI & reward-budget calculator (integer paise) */}
      <RoiCalculator />

      {/* 6. Complementary Studio & Campaign Partner creative services */}
      <SolutionsSection />

      {/* 7. Transparent pricing + approved itemised 30-day receipt */}
      <section
        id="pricing"
        className="w-full py-[64px] sm:py-[92px] bg-[var(--bg)] border-b border-[var(--border)] scroll-anchor"
      >
        <div className="hh-container space-y-[40px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[28px] lg:gap-[40px] items-start">
            <div className="lg:col-span-6 space-y-[14px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                Pricing · One outlet · 30 days
              </p>
              <h2 className="font-display type-section font-normal text-[var(--ink)]">
                One quiet afternoon a week.
              </h2>
              <p className="text-[15px] sm:text-[16px] text-[var(--ink-muted)] leading-relaxed max-w-xl">
                Staff offer the pass after payment and confirm the qualifying order on return.
                HouseHour enforces your approved spending cap, tracks pass status, and records
                each redemption once. No automatic POS sync or guaranteed extra sales.
              </p>
            </div>

            {/* Approved itemised café receipt example */}
            <div className="lg:col-span-6 relative rounded-[18px] border border-dashed border-[#BFA98B] hh-paper-card p-[22px] sm:p-[26px] space-y-[12px] shadow-[0_14px_30px_-22px_rgba(33,27,23,0.3)]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                  Example 30-day receipt
                </p>
                <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Illustrative figures
                </span>
              </div>

              <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums">
                <div className="py-[9px] flex justify-between gap-[12px]">
                  <dt className="text-[var(--ink-muted)]">Automate · one outlet · 30 days</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                  </dd>
                </div>
                <div className="py-[9px] flex justify-between gap-[12px]">
                  <dt className="text-[var(--ink-muted)]">40 brownies at ₹20 each</dt>
                  <dd className="font-semibold text-[var(--ink)]">₹800</dd>
                </div>
                <div className="pt-[11px] flex justify-between gap-[12px] text-[16px]">
                  <dt className="font-semibold text-[var(--ink)]">
                    Example service fee plus rewards
                  </dt>
                  <dd className="font-bold text-[var(--accent)]">₹2,299</dd>
                </div>
              </dl>

              <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed pt-[6px] border-t border-[var(--border)]">
                Your café funds its own rewards. Excludes staff and other operating costs;
                reservations are commitments — never spending. With ₹250 staff cost (₹2,549
                total) at ₹110 contribution per extra order before rewards, 24 extra orders
                cover these stated costs.
              </p>
            </div>
          </div>

          {/* Three transparent packages */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-[20px] items-stretch">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.slug}
                className={`rounded-[22px] p-[26px] sm:p-[30px] flex flex-col justify-between gap-[24px] ${
                  tier.featured
                    ? "border-2 border-[var(--ink)] bg-[var(--surface-raised)] shadow-[0_18px_40px_-24px_rgba(33,27,23,0.3)]"
                    : "border border-[var(--border)] bg-[var(--surface-raised)]"
                }`}
              >
                <div className="space-y-[20px]">
                  <div className="flex flex-wrap items-start justify-between gap-[12px] pb-[18px] border-b border-[var(--border)]">
                    <div className="min-w-0">
                      <h3 className="font-display text-[28px] sm:text-[32px] font-normal text-[var(--ink)] leading-none">
                        {tier.name}
                      </h3>
                      <p className="text-[13px] text-[var(--ink-muted)] mt-[6px]">
                        {tier.subtitle}
                      </p>
                    </div>
                    <div className="text-left min-[380px]:text-right shrink-0">
                      <p className="font-display text-[32px] sm:text-[36px] font-normal leading-none tabular-nums text-[var(--ink)]">
                        {formatPaiseToINR(tier.pricePaise)}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-[4px]">
                        / outlet · 30 days
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-[10px] text-[14px] sm:text-[15px] text-[var(--ink)]">
                    {tier.items.map((item) => (
                      <li key={item} className="flex items-start gap-[10px] leading-snug">
                        <span aria-hidden="true" className="text-[var(--accent)] font-bold shrink-0">
                          —
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-[12px] pt-[16px] border-t border-[var(--border)]">
                  <Link
                    href={`/pilot?plan=${tier.slug}`}
                    className={`hh-press w-full inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[22px] rounded-full text-[14px] font-semibold whitespace-nowrap ${
                      tier.featured
                        ? "bg-[var(--accent)] text-[var(--bg)] hover:bg-[var(--accent-hover)]"
                        : "border border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    {tier.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed">
                    {tier.note} No payment is taken when you enquire.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Expanded Practical FAQ */}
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
                Reward budgets, validity, duplicate scans, privacy, staff operations, auth,
                POS limits, pricing, and cancellation.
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

      {/* 9. Quiet closing invitation */}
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
