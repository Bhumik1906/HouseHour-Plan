import type { Metadata } from "next";
import Link from "next/link";
import { brandConfig } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Plain-language terms for HouseHour pilot enquiries, service packages, and reward budgets.",
};

export default function TermsPage() {
  return (
    <div className="hh-container py-16 sm:py-24 max-w-3xl space-y-10">
      <div className="space-y-3 pb-8 border-b border-[var(--border)]">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--eucalyptus-deep)]">
          Legal · {brandConfig.name}
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-normal text-[var(--ink)] leading-none">
          Terms Summary
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Clear expectations for pilot enquiries, proposed packages, and café-funded rewards.
        </p>
      </div>

      <div className="space-y-8 text-[15px] leading-relaxed text-[var(--ink)]">
        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Pilot enquiries</h2>
          <p className="text-[var(--ink-muted)]">
            Submitting an enquiry via <Link href="/pilot" className="underline underline-offset-4">/pilot</Link> is
            non-binding. No payment is collected on submission, and no outlet is enrolled
            automatically.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Reward funding &amp; limits</h2>
          <p className="text-[var(--ink-muted)]">
            Participating cafés fund their own guest rewards separately from the HouseHour
            service fee. Rewards are governed by the owner-approved rupee cap and return window
            configured in Asia/Kolkata (IST).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">No automatic POS or sales guarantees</h2>
          <p className="text-[var(--ink-muted)]">
            HouseHour does not claim automatic POS integration or guaranteed incremental sales.
            Counter staff verify qualifying orders before serving rewards. All calculator figures
            and homepage demonstrations are strictly illustrative samples.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Studio &amp; Campaign Partner scope</h2>
          <p className="text-[var(--ink-muted)]">
            Studio video editing (₹2,500) is optional and may be requested standalone or paired
            with Automate (₹1,499) as Campaign Partner (₹3,999). Exact creative deliverables,
            turnaround times, and renewal terms are confirmed directly during the enquiry.
          </p>
        </section>
      </div>
    </div>
  );
}
