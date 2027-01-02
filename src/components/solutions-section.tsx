import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STUDIO_PRICE_PAISE, formatPaiseToINR } from "@/lib/pricing";

const STUDIO_POINTS = [
  {
    title: "Raw vertical clips supplied by your café",
    body: "Film quick clips on your own phone during normal service. HouseHour handles the editing work around your approved quiet-hour brief.",
  },
  {
    title: "Your café retains ownership of footage",
    body: "Original raw clips stay yours. Completed edits are delivered ready for you to publish on your own social account.",
  },
  {
    title: "Scope and turnaround agreed during enquiry",
    body: "We do not invent fixed reel quotas, turnaround guarantees, or sample client portfolios. Exact deliverables are confirmed before work begins.",
  },
] as const;

export function SolutionsSection() {
  return (
    <section
      id="studio"
      aria-label="HouseHour Studio editing service"
      className="w-full py-[80px] sm:py-[112px] bg-[#F3F0E9] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[44px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[28px] lg:gap-[40px] items-start">
          <div className="lg:col-span-6 space-y-[14px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#85543C]">
              HouseHour Studio · Optional add-on
            </p>
            <h2 className="font-display type-section text-[#252722]">
              Video editing, <em className="italic text-[#4F5544]">only</em> if you want it.
            </h2>
            <p className="text-[15.5px] sm:text-[16.5px] text-[#5A5D54] leading-relaxed max-w-xl">
              Studio is a standalone editing service for independent cafés. Buy it on its own
              or pair it with Automate under Campaign Partner — and renew either service
              independently after 30 days.
            </p>
            <div className="pt-[8px] flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px] tabular-nums">
              <span className="font-display text-[38px] text-[#252722] leading-none">
                {formatPaiseToINR(STUDIO_PRICE_PAISE)}
              </span>
              <span className="text-[13px] text-[#5A5D54]">/ outlet · 30 days · editing only</span>
            </div>
            <div className="pt-[10px] flex flex-wrap gap-[12px]">
              <Link
                href="/pilot?plan=studio"
                className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[46px] px-[22px] rounded-full border border-[#382F28] text-[#252722] text-[14px] font-semibold hover:bg-[#EDE9E0]"
              >
                Enquire about Studio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/pilot?plan=campaign_partner"
                className="hh-press inline-flex items-center justify-center min-h-[46px] px-[20px] rounded-full text-[14px] font-medium text-[#5A5D54] hover:text-[#252722] hh-link-underline"
              >
                Or combine with Automate →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {STUDIO_POINTS.map((item, idx) => (
              <div key={item.title} className="py-[22px] flex gap-[18px] items-start">
                <span className="font-mono text-[12px] font-semibold text-[#85543C] tabular-nums pt-[3px]">
                  0{idx + 1}
                </span>
                <div className="space-y-[4px]">
                  <h3 className="text-[16px] font-semibold text-[#252722]">{item.title}</h3>
                  <p className="text-[14.5px] text-[#5A5D54] leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
