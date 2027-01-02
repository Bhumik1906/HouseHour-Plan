import type { Metadata } from "next";
import Link from "next/link";
import { brandConfig } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "How HouseHour handles pilot enquiries, workspace accounts, and browser-saved guest passes.",
};

export default function PrivacyPage() {
  return (
    <div className="hh-container py-16 sm:py-24 max-w-3xl space-y-10">
      <div className="space-y-3 pb-8 border-b border-[var(--border)]">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--eucalyptus-deep)]">
          Legal · {brandConfig.name}
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-normal text-[var(--ink)] leading-none">
          Privacy Notice
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Plain-language summary of what {brandConfig.name} collects and what it deliberately
          avoids.
        </p>
      </div>

      <div className="space-y-8 text-[15px] leading-relaxed text-[var(--ink)]">
        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Guest return passes</h2>
          <p className="text-[var(--ink-muted)]">
            Guests do not need to create an account, install an app, or share a phone number
            or email address to save or redeem a pass. Pass credentials are stored locally in
            the guest’s own browser using opaque, random tokens; only SHA-256 hashes are stored
            in the application database schema. Clearing browser data or switching devices
            removes local access to that saved pass.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Pilot enquiries</h2>
          <p className="text-[var(--ink-muted)]">
            When a café owner submits the enquiry form on <Link href="/pilot" className="underline underline-offset-4">/pilot</Link>,
            we store the café name, contact method, selected package preference, and optional
            quiet-afternoon note strictly to follow up about a pilot. We do not sell enquiry
            details or trigger automatic billing.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Interactive public demo</h2>
          <p className="text-[var(--ink-muted)]">
            The public interactive demo runs entirely in your browser using fictional sample
            cafés and isolated session storage. It never writes to live outlet budgets or
            customer records.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-2xl font-normal">Owner &amp; staff workspaces</h2>
          <p className="text-[var(--ink-muted)]">
            Authenticated workspace access uses role-based permissions and database row-level
            security once connected to a hosted Supabase project. Credentials and service keys
            are never exposed to client-side code.
          </p>
        </section>
      </div>
    </div>
  );
}
