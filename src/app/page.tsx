import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { brandConfig } from "@/lib/brand";
import {
  PLANS,
  PRICING_FAQS,
  formatPaiseToINR,
} from "@/lib/pricing";
import { DEMO_CAFES, computeDemoBudget } from "@/lib/demo-fixture";
import { CounterPhonePassSvg } from "@/components/counter-phone-pass-svg";

const sampleCafe = DEMO_CAFES[0]!;
const settledBudget = computeDemoBudget(sampleCafe, "redeemed");

const RESPONSIBILITIES = [
  {
    role: "Bhumik",
    scope: "Offer setup & review",
    detail:
      "Configures your recurring Wednesday terms, checks every edit against those terms before handoff, and reviews pilot feedback with you.",
  },
  {
    role: "Two editors",
    scope: "Four short vertical Reels",
    detail:
      "Editor A produces Reels 1 and 3 (coffee hook & return reward). Editor B produces Reels 2 and 4 (saving the pass & window reminder).",
  },
  {
    role: "Café owner",
    scope: "Footage, approval & posting",
    detail:
      "Supplies raw phone clips from normal service, approves the exact offer terms and final edits, and publishes from your own account.",
  },
  {
    role: "Counter staff",
    scope: "Two quick counter steps",
    detail:
      "Shows a code after a guest pays, then checks the qualifying purchase on the return Wednesday before handing over the reward.",
  },
  {
    role: "Planned software",
    scope: "Eligibility, caps & reporting",
    detail:
      "Handles pass rules, reward budget reservations, expiry windows and weekly summaries in upcoming releases. Simulated in Phase 1.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      {/* HERO */}
      <section className="pt-12 pb-12 sm:pt-20 sm:pb-16 border-b border-[var(--border)]">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)] mb-4">
            {brandConfig.name} · {brandConfig.city} Pilot Validation
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-[3.5rem] leading-[1.08] tracking-tight text-[var(--ink)] font-normal">
            Give guests a reason to come back on Wednesday.
          </h1>
          <p className="mt-5 text-base sm:text-lg leading-relaxed text-[var(--ink-muted)] max-w-2xl">
            {brandConfig.name} edits your café’s footage, runs a return offer within an
            agreed reward budget, and shows how many extra orders would cover the cost.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
            <Link
              href="/demo"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] transition-colors"
            >
              Try the Wednesday demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pilot"
              className="inline-flex items-center justify-center min-h-[48px] px-6 border border-[var(--ink)] text-[var(--ink)] text-sm font-semibold rounded-sm hover:bg-[var(--surface)] transition-colors"
            >
              Request a pilot
            </Link>
          </div>

          <p className="mt-5 text-xs text-[var(--ink-muted)] leading-relaxed">
            Available today: pilot enquiries and owner/staff outlet setup.{" "}
            <span className="font-medium text-[var(--ink)]">
              The reward pass and reporting screens are labelled simulations.
            </span>
          </p>
        </div>

        <div className="mt-12 pt-8 border-t border-[var(--border)]">
          <CounterPhonePassSvg />
        </div>
      </section>

      {/* ONE MEMORABLE WEDNESDAY EXAMPLE */}
      <section id="example" className="py-14 sm:py-16 border-b border-[var(--border)]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
              One example · Same terms throughout
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink)]">
              How one Wednesday offer holds together
            </h2>
          </div>
          <span className="inline-flex items-center self-start sm:self-auto px-2.5 py-1 text-xs font-medium bg-[var(--warn-bg)] border border-[var(--warn-border)] text-[var(--warn-ink)] rounded-sm">
            Fictional sample · simulated dates
          </span>
        </div>

        <div className="border-t border-b border-[var(--border)] divide-y md:divide-y-0 md:divide-x divide-[var(--border)] grid grid-cols-1 md:grid-cols-3 bg-[var(--surface-raised)]">
          {/* Column 1: Reel Storyboard */}
          <div className="p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-3">
                1 · Reel storyboard
              </p>
              <p className="font-display text-xl text-[var(--ink)] mb-2">
                {sampleCafe.name}
              </p>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-4">
                Raw café clips edited into a 15-second vertical Reel that explains the exact
                return window — never promising a free item just for watching.
              </p>
              <ol className="space-y-2 text-xs text-[var(--ink)] border-t border-[var(--border)] pt-3">
                {sampleCafe.storyboard.slice(0, 3).map((frame) => (
                  <li key={frame.number} className="flex gap-2">
                    <span className="tabular-nums font-semibold text-[var(--accent)] shrink-0">
                      0{frame.number}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      <span className="font-medium text-[var(--ink)]">{frame.label}:</span>{" "}
                      {frame.visual}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-4 pt-3 border-t border-[var(--border)] text-xs text-[var(--ink-muted)]">
              On-screen terms match the pass word for word.
            </p>
          </div>

          {/* Column 2: Saved Return Pass */}
          <div className="p-6 flex flex-col justify-between bg-[var(--accent-tint)]/55">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] mb-3">
                2 · Saved return pass
              </p>
              <div className="border border-[var(--accent)]/40 bg-[var(--bg)] p-4 rounded-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--warn-ink)] mb-1">
                  Sample pass · not redeemable
                </p>
                <p className="font-display text-lg text-[var(--ink)]">
                  {sampleCafe.rewardItem}
                </p>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  Condition:{" "}
                  <span className="font-medium text-[var(--ink)]">
                    {sampleCafe.qualifyingPurchase}
                  </span>
                </p>
                <dl className="mt-3 pt-3 border-t border-[var(--border)] space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Issued after</dt>
                    <dd className="tabular-nums font-medium text-[var(--ink)]">
                      Mon 4 Jan 2027
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Valid window</dt>
                    <dd className="tabular-nums font-medium text-[var(--ink)]">
                      Wed 6 Jan · 2–5 pm IST
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--ink-muted)]">Guest account</dt>
                    <dd className="font-medium text-[var(--ink)]">None required</dd>
                  </div>
                </dl>
              </div>
            </div>
            <p className="mt-4 pt-3 border-t border-[var(--border)] text-xs text-[var(--ink-muted)]">
              Saved only after a paid visit. Free for guests.
            </p>
          </div>

          {/* Column 3: Owner Summary */}
          <div className="p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-3">
                3 · Owner summary
              </p>
              <p className="font-display text-xl text-[var(--ink)] mb-2">
                Budget stays capped
              </p>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-4">
                After one simulated claim and redemption, the same{" "}
                <span className="tabular-nums font-medium text-[var(--ink)]">
                  {formatPaiseToINR(sampleCafe.rewardUnitPaise)}
                </span>{" "}
                reward moves from reserved to spent — never deducted twice.
              </p>
              <dl className="border-t border-[var(--border)] pt-3 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-[var(--ink-muted)]">Agreed cap</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {formatPaiseToINR(settledBudget.capPaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--ink-muted)]">Reserved</dt>
                  <dd className="font-medium text-[var(--ink)]">
                    {formatPaiseToINR(settledBudget.reservedPaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--ink-muted)]">Spent</dt>
                  <dd className="font-medium text-[var(--ink)]">
                    {formatPaiseToINR(settledBudget.spentPaise)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-[var(--border)]">
                  <dt className="font-medium text-[var(--ink)]">Available</dt>
                  <dd className="font-semibold text-[var(--accent)]">
                    {formatPaiseToINR(settledBudget.availablePaise)}
                  </dd>
                </div>
              </dl>
            </div>
            <p className="mt-4 pt-3 border-t border-[var(--border)] text-xs text-[var(--ink-muted)]">
              One redemption does not prove an extra sale or unique customer.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between flex-wrap gap-4">
          <p className="text-sm text-[var(--ink-muted)]">
            Illustrative break-even: at{" "}
            <span className="tabular-nums font-medium text-[var(--ink)]">
              {formatPaiseToINR(sampleCafe.avgOrderContributionPaise)}
            </span>{" "}
            contribution per extra order, about{" "}
            <span className="tabular-nums font-semibold text-[var(--ink)]">
              {sampleCafe.breakEvenExampleOrders} extra orders
            </span>{" "}
            would cover a{" "}
            <span className="tabular-nums font-medium text-[var(--ink)]">
              {formatPaiseToINR(sampleCafe.capPaise)}
            </span>{" "}
            reward cap.
          </p>
          <Link
            href="/demo"
            className="text-sm font-semibold text-[var(--accent)] hover:underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[44px]"
          >
            Walk through all 5 steps
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* WHO DOES THE WORK */}
      <section className="py-14 sm:py-16 border-b border-[var(--border)]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
              Clear roles
            </p>
            <h2 className="font-display text-3xl font-normal tracking-tight text-[var(--ink)]">
              Who does the work
            </h2>
            <p className="mt-3 text-sm text-[var(--ink-muted)] leading-relaxed">
              No agency retainer, no camera crew at your tables, and no password handovers.
              Every step has one clear owner.
            </p>
          </div>
          <div className="md:col-span-8">
            <dl className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              {RESPONSIBILITIES.map((item) => (
                <div
                  key={item.role}
                  className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4"
                >
                  <dt className="sm:col-span-4">
                    <span className="font-semibold text-sm text-[var(--ink)] block">
                      {item.role}
                    </span>
                    <span className="text-xs text-[var(--accent)] font-medium">
                      {item.scope}
                    </span>
                  </dt>
                  <dd className="sm:col-span-8 text-sm text-[var(--ink-muted)] leading-relaxed">
                    {item.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* CURRENT AVAILABILITY */}
      <section className="py-12 border-b border-[var(--border)]">
        <div className="bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-8 rounded-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)] mb-2">
            Current availability · Release {brandConfig.releaseVersion}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--accent)] mb-2">
                Working now (Phase 1)
              </h3>
              <ul className="space-y-1.5 text-sm text-[var(--ink)]">
                <li>• Offer overview, proposed pricing and FAQs</li>
                <li>• Private pilot enquiry submission</li>
                <li>• Authenticated owner outlet setup and settings</li>
                <li>• Read-only staff café view and counter walkthrough</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--warn-ink)] mb-2">
                Simulated or planned (not live)
              </h3>
              <ul className="space-y-1.5 text-sm text-[var(--ink-muted)]">
                <li>• Five-step Wednesday demo (fictional fixture only)</li>
                <li>• Live campaign editor and pass issuance</li>
                <li>• Real QR scanning, reward ledger and reservations</li>
                <li>• Automated weekly reports and guest messaging</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-14 sm:py-16 border-b border-[var(--border)] scroll-mt-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
            Proposed pilot pricing
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink)]">
            Simple fees per outlet, per 30 days
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
            No live billing is enabled in Phase 1. Choose the option that fits how you want to
            test a quiet afternoon — or pick “Help me choose” on the enquiry form.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 border-t border-b border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)] bg-[var(--surface-raised)]">
          {PLANS.map((plan) => {
            const isFlagship = plan.slug === "campaign_partner";
            return (
              <div
                key={plan.slug}
                className={`p-6 sm:p-7 flex flex-col justify-between ${
                  isFlagship ? "bg-[var(--accent-tint)]/60" : ""
                }`}
              >
                <div>
                  <div className="min-h-[22px] mb-2">
                    {plan.badge && (
                      <span className="inline-flex px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-[var(--accent)] text-[#FAF9F6] rounded-sm whitespace-nowrap">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-medium text-[var(--ink)] mb-3">
                    {plan.name}
                  </h3>

                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="font-display text-4xl font-normal tabular-nums text-[var(--ink)]">
                      {formatPaiseToINR(plan.pricePaise)}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {plan.billingCycle}
                    </span>
                  </div>

                  {plan.breakdown && (
                    <dl className="mt-3 mb-4 py-2.5 border-t border-b border-[var(--accent)]/25 space-y-1 text-xs tabular-nums">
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

                  <p className="mt-3 text-sm text-[var(--ink-muted)] leading-relaxed">
                    {plan.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm text-[var(--ink)] border-t border-[var(--border)] pt-5">
                    {plan.includes.map((line) => (
                      <li key={line} className="flex items-start gap-2 leading-snug">
                        <span
                          aria-hidden="true"
                          className="text-[var(--accent)] font-bold shrink-0"
                        >
                          —
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-4 border-t border-[var(--border)]">
                  <p className="text-xs text-[var(--ink-muted)] mb-4 min-h-[2rem]">
                    {plan.note}
                  </p>
                  <Link
                    href={`/pilot?plan=${plan.slug}`}
                    className={`inline-flex w-full items-center justify-center min-h-[46px] px-4 text-sm font-semibold rounded-sm transition-colors ${
                      isFlagship
                        ? "bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)]"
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

        <p className="mt-5 text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed max-w-3xl">
          Pass use is free for guests. The café funds rewards separately within the budget cap
          you agree to before launch. Any future messaging expense must be disclosed before
          activation. Proposed fees do not guarantee revenue or repeat visits, and submitting an
          enquiry never enrols you automatically.
        </p>

        {/* Practical FAQs */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <h3 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)]">
              Practical questions
            </h3>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Straight answers on filming, staff time, rewards and what this release measures.
            </p>
          </div>
          <div className="md:col-span-8 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {PRICING_FAQS.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm sm:text-base font-medium text-[var(--ink)] min-h-[36px]">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-[var(--accent)] font-normal text-xl leading-none shrink-0 group-open:rotate-45 transition-transform"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm text-[var(--ink-muted)] leading-relaxed pr-6">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="py-14 sm:py-16 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-normal text-[var(--ink)]">
            Walk through the demo before deciding.
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Takes about a minute on your phone. No sign-in, no live data, no sales call
            triggered.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <Link
            href="/demo"
            className="inline-flex items-center justify-center min-h-[48px] px-6 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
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
