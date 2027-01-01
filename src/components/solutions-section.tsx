import Link from "next/link";
import { ArrowRight, Clapperboard, FileText, Repeat } from "lucide-react";
import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
} from "@/lib/pricing";

const WORKFLOW_STEPS = [
  {
    icon: FileText,
    title: "Shared brief",
    text: "Start with your approved quiet-hour terms so every visual cue and date matches what counter staff honour.",
  },
  {
    icon: Clapperboard,
    title: "Café-supplied clips",
    text: "You film short vertical clips on your own phone and retain full ownership. Exact creative scope is agreed during enquiry.",
  },
  {
    icon: Repeat,
    title: "Independent renewal",
    text: "Book Studio standalone or pair it with Automate as Campaign Partner. Renew either service separately after 30 days.",
  },
] as const;

export function SolutionsSection() {
  return (
    <section
      id="solutions"
      aria-label="Complementary video editing services"
      className="w-full py-[64px] sm:py-[88px] bg-[var(--surface-soft)] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[36px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-end">
          <div className="lg:col-span-7 space-y-[8px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
              Optional creative service
            </p>
            <h2 className="font-display type-section font-normal text-[var(--ink)]">
              Studio editing, when you want it.
            </h2>
          </div>
          <p className="lg:col-span-5 text-[15px] sm:text-[16px] text-[var(--ink-muted)] leading-relaxed">
            Automate ({formatPaiseToINR(AUTOMATE_PRICE_PAISE)}) runs the pass and budget system.
            Studio ({formatPaiseToINR(STUDIO_PRICE_PAISE)}) is a separate, optional editing
            service for cafés that want help turning raw clips into promotional video.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px]">
          {WORKFLOW_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-raised)] p-[24px] space-y-[12px]"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
                  <span className="text-[12px] font-semibold text-[var(--ink-muted)] tabular-nums">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="font-display text-[24px] font-normal text-[var(--ink)]">
                  {step.title}
                </h3>
                <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed">{step.text}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-[20px] border border-[var(--border-strong)] bg-[var(--bg)] p-[24px] sm:p-[28px] flex flex-col md:flex-row md:items-center md:justify-between gap-[20px]">
          <div className="space-y-[6px] max-w-2xl">
            <h3 className="font-display text-[26px] font-normal text-[var(--ink)]">
              Pair both with Campaign Partner ({formatPaiseToINR(CAMPAIGN_PARTNER_PRICE_PAISE)})
            </h3>
            <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed">
              Combines Automate ({formatPaiseToINR(AUTOMATE_PRICE_PAISE)}) and Studio (
              {formatPaiseToINR(STUDIO_PRICE_PAISE)}) for one outlet over 30 days. Exact
              editing deliverables and turnaround are confirmed directly during your enquiry —
              no fabricated portfolio reels or guaranteed reach claims.
            </p>
          </div>
          <div className="flex flex-wrap gap-[10px] shrink-0">
            <Link
              href="/pilot?plan=studio"
              className="hh-press inline-flex items-center justify-center min-h-[46px] px-[20px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold hover:bg-[var(--surface)]"
            >
              Enquire about Studio
            </Link>
            <Link
              href="/pilot?plan=campaign_partner"
              className="hh-press inline-flex items-center justify-center gap-[6px] min-h-[46px] px-[20px] rounded-full bg-[var(--ink)] text-[var(--bg)] text-[14px] font-semibold hover:bg-[var(--accent)]"
            >
              Campaign Partner
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
