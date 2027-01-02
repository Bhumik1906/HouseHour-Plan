import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroSection } from "@/components/hero-section";
import { MarqueeStrip } from "@/components/marquee-strip";
import { V2InteractiveDemo } from "@/components/v2-interactive-demo";
import { ThreeSceneStory } from "@/components/three-scene-story";
import { BudgetEngineSection } from "@/components/budget-engine";
import { ProductBenefits } from "@/components/product-benefits";
import { ReportingExperience } from "@/components/reporting-experience";
import { RoiCalculator } from "@/components/roi-calculator";
import { SolutionsSection } from "@/components/solutions-section";
import { MagneticWrap, ParallaxLayer } from "@/components/motion-primitives";
import {
  PLANS,
  AUTOMATE_PRICE_PAISE,
  PRICING_FAQS,
  formatPaiseToINR,
} from "@/lib/pricing";
import { CANONICAL_PRODUCTION_URL } from "@/lib/brand";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "HouseHour",
      url: CANONICAL_PRODUCTION_URL,
      description:
        "Controlled, time-limited return passes and owner-approved reward budgets for independent cafés in Vadodara.",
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

      {/* 1–2. Navigation (in layout) + Minimal Glass Hero */}
      <HeroSection />

      {/* Slim GPU marquee strip */}
      <MarqueeStrip tone="light" />

      {/* 3. Product Preview — OWNER | STAFF | GUEST interactive simulator */}
      <V2InteractiveDemo embedded />

      {/* 4. How HouseHour Works — single DOM 4-step journey */}
      <ThreeSceneStory />

      {/* 5. The Reward Budget — interactive integer-paise invariant */}
      <BudgetEngineSection />

      {/* 6. Product Benefits — practical counter controls */}
      <ProductBenefits />

      {/* 7. The Reporting Experience — recorded vs manual bill counts */}
      <ReportingExperience />

      {/* 8. ROI Calculator — integer-paise estimator */}
      <RoiCalculator />

      {/* 9. Studio — standalone optional editing service */}
      <SolutionsSection />

      {/* 10. Pricing — Automate / Studio / Campaign Partner */}
      <section
        id="pricing"
        className="w-full py-[80px] sm:py-[112px] bg-[#EDE9E0] border-b border-[var(--border)] scroll-anchor"
      >
        <div className="hh-container space-y-[44px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[28px] lg:gap-[40px] items-start">
            <div className="lg:col-span-6 space-y-[14px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--olive-deep)]">
                Pricing · Per outlet · 30 days
              </p>
              <h2 className="font-display type-section text-[#252722]">
                Straightforward packages. <em className="italic text-[#85543C]">Separate</em> reward
                budgets.
              </h2>
              <p className="text-[15.5px] sm:text-[16px] text-[#5A5D54] leading-relaxed max-w-xl">
                HouseHour charges for the service package — never by taking ownership of your
                reward budget. Studio is optional and both services can be renewed independently.
              </p>
            </div>

            <ParallaxLayer speed={-0.04} className="lg:col-span-6">
              <div className="hh-glass-light hh-card-hover rounded-[20px] border border-dashed border-[#BFB7A8] p-[24px] sm:p-[28px] space-y-[12px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4F5544]">
                  Illustrative 30-day example
                </p>
                <span className="text-[11px] font-medium text-[#73756C]">Sample figures</span>
              </div>
              <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums">
                <div className="py-[9px] flex justify-between gap-[12px]">
                  <dt className="text-[#5A5D54]">Automate · one outlet · 30 days</dt>
                  <dd className="font-semibold text-[#252722]">
                    {formatPaiseToINR(AUTOMATE_PRICE_PAISE)}
                  </dd>
                </div>
                <div className="py-[9px] flex justify-between gap-[12px]">
                  <dt className="text-[#5A5D54]">40 redeemed brownies at ₹20 unit cost</dt>
                  <dd className="font-semibold text-[#252722]">₹800</dd>
                </div>
                <div className="pt-[11px] flex justify-between gap-[12px] text-[15.5px]">
                  <dt className="font-semibold text-[#252722]">Service fee + example rewards</dt>
                  <dd className="font-bold text-[#252722]">₹2,299</dd>
                </div>
              </dl>
              <p className="text-[12px] text-[#5A5D54] leading-relaxed pt-[6px] border-t border-[var(--border)]">
                Your café funds its own rewards separately. No payment is collected when
                submitting a pilot enquiry, and enquiries never automatically enrol an outlet.
              </p>
              </div>
            </ParallaxLayer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-[20px] items-stretch">
            {PLANS.map((tier) => {
              const featured = tier.slug === "automate";
              return (
                <div
                  key={tier.slug}
                  className={`hh-card-hover rounded-[22px] p-[26px] sm:p-[32px] flex flex-col justify-between gap-[24px] ${
                    featured
                      ? "on-dark hh-glass-dark text-[#F3F0E9]"
                      : "hh-glass-light text-[#252722]"
                  }`}
                >
                  <div className="space-y-[20px]">
                    <div
                      className={`flex flex-wrap items-start justify-between gap-[12px] pb-[18px] border-b ${
                        featured ? "border-[rgba(243,240,233,0.14)]" : "border-[var(--border)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <h3 className="font-display text-[32px] font-normal leading-none">
                          {tier.name}
                        </h3>
                        <p
                          className={`text-[13px] mt-[6px] max-w-[26ch] ${
                            featured ? "text-[#F3F0E9]/70" : "text-[#5A5D54]"
                          }`}
                        >
                          {tier.summary}
                        </p>
                      </div>
                      <div className="text-left shrink-0 tabular-nums">
                        <p
                          className={`font-display text-[36px] font-normal leading-none ${
                            featured ? "text-[#F3F0E9]" : "text-[#252722]"
                          }`}
                        >
                          {formatPaiseToINR(tier.pricePaise)}
                        </p>
                        <p
                          className={`text-[11px] mt-[4px] ${
                            featured ? "text-[#F3F0E9]/60" : "text-[#73756C]"
                          }`}
                        >
                          {tier.billingCycle}
                        </p>
                      </div>
                    </div>

                    <ul className="space-y-[10px] text-[14px] sm:text-[14.5px]">
                      {tier.includes.map((item) => (
                        <li key={item} className="flex items-start gap-[10px] leading-snug">
                          <span
                            aria-hidden="true"
                            className={`font-semibold shrink-0 ${
                              featured ? "text-[#C7967A]" : "text-[#85543C]"
                            }`}
                          >
                            —
                          </span>
                          <span className={featured ? "text-[#F3F0E9]/88" : "text-[#252722]"}>
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className={`space-y-[12px] pt-[16px] border-t ${
                      featured ? "border-[rgba(243,240,233,0.14)]" : "border-[var(--border)]"
                    }`}
                  >
                    <Link
                      href={`/pilot?plan=${tier.slug}`}
                      className={`hh-press w-full inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[22px] rounded-full text-[14px] font-semibold whitespace-nowrap ${
                        featured
                          ? "bg-[#F3F0E9] text-[#252722] hover:bg-[#FBFAF7]"
                          : "border border-[#382F28] text-[#252722] hover:bg-[#EDE9E0]"
                      }`}
                    >
                      {tier.ctaLabel}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <p
                      className={`text-[12px] leading-relaxed ${
                        featured ? "text-[#F3F0E9]/62" : "text-[#5A5D54]"
                      }`}
                    >
                      {tier.note} No payment when enquiring.
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. FAQ */}
      <section
        id="faq"
        className="w-full py-[80px] sm:py-[104px] bg-[#F3F0E9] border-b border-[var(--border)] scroll-anchor"
      >
        <div className="hh-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-[32px] lg:gap-[48px]">
            <div className="md:col-span-4 space-y-[10px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--olive-deep)]">
                FAQ
              </p>
              <h2 className="font-display text-[38px] sm:text-[46px] font-normal text-[#252722] leading-[1.04]">
                Plain answers, no fine print.
              </h2>
              <p className="text-[15px] text-[#5A5D54] leading-relaxed">
                How budgets reserve and release, expiry timing, guest browser storage, POS
                limits, permissions, pricing, and pausing.
              </p>
            </div>

            <div className="md:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {PRICING_FAQS.map((item) => (
                <details key={item.q} className="group py-[18px]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-[16px] text-[15.5px] font-medium text-[#252722] min-h-[40px]">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-[#85543C] text-[22px] leading-none shrink-0 transition-transform duration-150 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-[10px] text-[14.5px] text-[#5A5D54] leading-relaxed pr-[24px]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Subtle dark marquee before closing call-to-action */}
      <MarqueeStrip tone="dark" />

      {/* 12. Final CTA */}
      <section className="w-full py-[84px] sm:py-[120px] bg-[#FBFAF7] text-[#252722]">
        <div className="hh-container flex flex-col lg:flex-row lg:items-end lg:justify-between gap-[32px]">
          <div className="space-y-[14px] max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#85543C]">
              Pilot enquiry · Vadodara
            </p>
            <h2 className="font-display text-[44px] sm:text-[64px] lg:text-[74px] font-normal leading-[0.98] text-[#252722]">
              Which afternoon is <em className="italic text-[#85543C]">usually quiet?</em>
            </h2>
            <p className="text-[16px] sm:text-[18px] text-[#5A5D54] max-w-[44ch]">
              Start with one afternoon, one reward and a clear limit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-[12px] shrink-0">
            <MagneticWrap>
              <Link
                href="/pilot?plan=automate"
                className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--espresso)] text-[#FBFAF7] text-[15px] font-semibold hover:bg-[#252722]"
              >
                Request a pilot
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </MagneticWrap>
            <Link
              href="/#product"
              className="hh-press inline-flex items-center justify-center min-h-[52px] px-[22px] rounded-full border border-[#C2B9AA] text-[#252722] text-[15px] font-medium hover:border-[#382F28]"
            >
              Explore the demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
