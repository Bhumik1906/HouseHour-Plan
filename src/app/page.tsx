import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  PLANS,
  PRICING_FAQS,
  formatPaiseToINR,
} from "@/lib/pricing";
import { StorefrontIllustration } from "@/components/storefront-svg";

const STUDIO_FRAMES = [
  {
    reel: "Reel 1 · Editor A",
    title: "Cold coffees",
    timing: "0–15s · 9:16",
    note: "Calm afternoon pour introducing the Wednesday plan. Terms match the pass word for word.",
    caption: "“Buy any coffee today to save a return pass for Wednesday.”",
  },
  {
    reel: "Reel 2 · Editor B",
    title: "Pass saving",
    timing: "0–18s · 9:16",
    note: "Shows a paying guest saving the pass after billing — no app, phone number, or account.",
    caption: "“Ask at the counter right after you pay.”",
  },
  {
    reel: "Reel 3 · Editor A",
    title: "Mini brownie",
    timing: "0–15s · 9:16",
    note: "Mini brownie paired strictly with two cold coffees — never implies a standalone freebie.",
    caption: "“Buy 2 cold coffees → add 1 mini brownie.”",
  },
  {
    reel: "Reel 4 · Editor B",
    title: "Return reminder",
    timing: "0–14s · 9:16",
    note: "Reminds pass holders of the exact approved Wednesday window and 5 pm IST cutoff.",
    caption: "“Wed 2:00 pm inclusive to 5:00 pm exclusive IST.”",
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-6">
      {/* SPLIT EDITORIAL HERO */}
      <section className="pt-10 pb-14 sm:pt-16 sm:pb-20 border-b border-[var(--border)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="font-display text-[2.5rem] sm:text-6xl lg:text-[4.4rem] leading-[1.04] tracking-[-0.02em] text-[var(--ink)] font-normal">
              Give guests a reason to return{" "}
              <em className="italic text-[var(--accent)] font-normal">on Wednesday.</em>
            </h1>
            <p className="text-[17px] sm:text-lg leading-relaxed text-[var(--ink-muted)] max-w-xl">
              We edit your café’s Reels and run a return offer for your quiet hours. You set
              the reward budget.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 bg-[var(--accent)] text-[var(--bg)] text-[15px] font-semibold rounded-sm hover:bg-[var(--accent-hover)] transition-colors"
              >
                Try the Wednesday demo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/#pricing"
                className="inline-flex items-center justify-center min-h-[50px] px-6 border border-[var(--ink)] text-[var(--ink)] text-[15px] font-medium rounded-sm hover:bg-[var(--surface)] transition-colors"
              >
                See pricing
              </Link>
            </div>
            <p className="text-sm text-[var(--ink-muted)]">
              For independent cafés in Vadodara · Reward budget stays strictly capped.
            </p>
          </div>

          <div className="lg:col-span-5">
            <StorefrontIllustration />
          </div>
        </div>
      </section>

      {/* THREE CONNECTED STEPS */}
      <section id="how-it-works" className="py-16 sm:py-20 border-b border-[var(--border)] scroll-mt-10">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[var(--clay)] mb-2">How it works</p>
          <h2 className="font-display text-3xl sm:text-5xl font-normal tracking-[-0.015em] text-[var(--ink)] leading-[1.1]">
            Three quiet steps from Reel to return visit
          </h2>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] border-t border-b border-[var(--border)]">
          <li className="py-8 md:py-9 md:pr-8 space-y-3">
            <span className="font-display text-3xl text-[var(--clay)] tabular-nums">01</span>
            <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
              Show the offer in a Reel
            </h3>
            <p className="text-[16px] text-[var(--ink-muted)] leading-relaxed">
              Your café sends raw phone clips. Our two editors turn them into four vertical
              Reels with the exact approved return date and terms.
            </p>
          </li>

          <li className="py-8 md:py-9 md:px-8 space-y-3">
            <span className="font-display text-3xl text-[var(--clay)] tabular-nums">02</span>
            <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
              Save a pass after payment
            </h3>
            <p className="text-[16px] text-[var(--ink-muted)] leading-relaxed">
              After a guest pays, staff show a short-lived code. Guests save the pass in their
              browser — no app, account, or phone number required.
            </p>
          </li>

          <li className="py-8 md:py-9 md:pl-8 space-y-3">
            <span className="font-display text-3xl text-[var(--clay)] tabular-nums">03</span>
            <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
              Welcome the guest back
            </h3>
            <p className="text-[16px] text-[var(--ink-muted)] leading-relaxed">
              On the approved Wednesday window, staff scan the pass, confirm the qualifying
              purchase and serve the reward. The cap never overspends.
            </p>
          </li>
        </ol>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-[15px]">
          <p className="text-[var(--ink-muted)]">
            Watching a Reel never earns a free item — return passes start from a paid counter visit.
          </p>
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline underline-offset-4 min-h-[44px]"
          >
            Walk through the fictional Wednesday demo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* EDITORIAL STUDIO STORYBOARD SECTION */}
      <section id="studio" className="py-16 sm:py-20 border-b border-[var(--border)] scroll-mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[var(--clay)] mb-2">Studio · 4 vertical Reels</p>
            <h2 className="font-display text-3xl sm:text-5xl font-normal tracking-[-0.015em] text-[var(--ink)] leading-[1.1]">
              One approved brief, four edited storyboards
            </h2>
          </div>
          <p className="lg:col-span-5 text-[16px] text-[var(--ink-muted)] leading-relaxed">
            Bhumik reviews every cut before handoff. Editor A handles Reels 1 and 3; Editor B
            handles Reels 2 and 4. Your café supplies footage, approves terms and posts from
            your own account — up to two consolidated revision rounds per Reel.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STUDIO_FRAMES.map((frame, idx) => (
            <article key={frame.title} className="flex flex-col">
              {/* Clean 9:16 editorial storyboard card — NO fake play buttons */}
              <div className="aspect-[9/14] bg-[var(--surface)] border border-[var(--border)] rounded-sm p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-nums">
                  <span className="font-semibold text-[var(--ink)]">0{idx + 1}</span>
                  <span>{frame.timing}</span>
                </div>

                <div className="space-y-3 my-auto py-4">
                  <p className="text-xs font-semibold text-[var(--clay)]">{frame.reel}</p>
                  <h3 className="font-display text-3xl font-normal text-[var(--ink)] leading-tight">
                    {frame.title}
                  </h3>
                  <p className="text-sm italic text-[var(--ink-muted)] leading-relaxed border-l-2 border-[var(--accent)] pl-3">
                    {frame.caption}
                  </p>
                </div>

                <p className="text-xs text-[var(--ink-muted)] pt-3 border-t border-[var(--border)]">
                  Storyboard layout · owner approves final cut
                </p>
              </div>
              <p className="mt-3 text-sm text-[var(--ink-muted)] leading-relaxed">
                {frame.note}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-16 sm:py-20 border-b border-[var(--border)] scroll-mt-10">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[var(--clay)] mb-2">Proposed pricing</p>
          <h2 className="font-display text-3xl sm:text-5xl font-normal tracking-[-0.015em] text-[var(--ink)] leading-[1.1]">
            Plain fees per outlet, per 30 days
          </h2>
          <p className="mt-3 text-[16px] text-[var(--ink-muted)] leading-relaxed">
            No live billing yet. The café funds rewards separately within the budget cap you set.
            Submitting an enquiry never enrols you automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 border-t border-b border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
          {PLANS.map((plan) => {
            const isFlagship = plan.slug === "campaign_partner";
            return (
              <div
                key={plan.slug}
                className={`py-8 lg:px-7 first:lg:pl-0 last:lg:pr-0 flex flex-col justify-between ${
                  isFlagship ? "bg-[var(--surface)]/55 px-5 lg:px-7" : ""
                }`}
              >
                <div>
                  <div className="min-h-[24px] mb-2">
                    {plan.badge && (
                      <span className="inline-block text-xs font-semibold text-[var(--clay)]">
                        Recommended for first pilot
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-3xl font-normal text-[var(--ink)]">
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="font-display text-4xl sm:text-[2.75rem] tabular-nums text-[var(--ink)] font-normal">
                      {formatPaiseToINR(plan.pricePaise)}
                    </span>
                    <span className="text-sm text-[var(--ink-muted)]">
                      / 30 days
                    </span>
                  </div>

                  {plan.breakdown && (
                    <dl className="mt-4 py-3 border-t border-b border-[var(--border)] space-y-1.5 text-sm tabular-nums">
                      {plan.breakdown.map((line) => (
                        <div key={line.label} className="flex justify-between gap-2">
                          <dt className="text-[var(--ink-muted)]">{line.label}</dt>
                          <dd className="font-semibold text-[var(--ink)]">
                            {formatPaiseToINR(line.pricePaise)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  <p className="mt-4 text-[15px] text-[var(--ink-muted)] leading-relaxed">
                    {plan.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-[15px] text-[var(--ink)] border-t border-[var(--border)] pt-5">
                    {plan.includes.map((line) => (
                      <li key={line} className="flex items-start gap-2.5 leading-snug">
                        <span aria-hidden="true" className="text-[var(--clay)] font-bold shrink-0">
                          —
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-5 border-t border-[var(--border)]">
                  <p className="text-xs text-[var(--ink-muted)] mb-4 min-h-[2rem]">
                    {plan.note}
                  </p>
                  <Link
                    href={`/pilot?plan=${plan.slug}`}
                    className={`inline-flex w-full items-center justify-center min-h-[48px] px-5 text-sm font-semibold rounded-sm transition-colors ${
                      isFlagship
                        ? "bg-[var(--accent)] text-[var(--bg)] hover:bg-[var(--accent-hover)]"
                        : "border border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    {plan.ctaLabel}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Practical FAQs */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <h3 className="font-display text-3xl font-normal text-[var(--ink)]">
              Practical questions
            </h3>
            <p className="mt-2 text-[15px] text-[var(--ink-muted)] leading-relaxed">
              Clear answers on filming, posting, counter effort and rewards.
            </p>
          </div>
          <div className="md:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {PRICING_FAQS.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-[var(--ink)] min-h-[40px]">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-[var(--clay)] text-xl leading-none shrink-0 group-open:rotate-45 transition-transform"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-[15px] text-[var(--ink-muted)] leading-relaxed pr-6">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING CTA */}
      <section className="py-16 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)] leading-tight">
            Walk through one fictional Wednesday first.
          </h2>
          <p className="mt-2 text-[16px] text-[var(--ink-muted)]">
            No sign-in required. See how the budget cap protects your café before deciding.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <Link
            href="/demo"
            className="inline-flex items-center justify-center min-h-[48px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
          >
            Try the Wednesday demo
          </Link>
          <Link
            href="/pilot"
            className="inline-flex items-center justify-center min-h-[48px] px-6 border border-[var(--ink)] text-[var(--ink)] text-sm font-semibold rounded-sm hover:bg-[var(--surface)]"
          >
            Request a pilot
          </Link>
        </div>
      </section>
    </div>
  );
}
