import type { Metadata } from "next";
import { PilotForm } from "@/components/pilot-form";
import { getSupabaseServiceConfig } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Request a Pilot",
  description:
    "Request a HouseHour pilot for your independent café. No payment on enquiry, no automatic enrolment, private storage.",
};

export default async function PilotPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const params = await searchParams;
  const storageConfigured = !!getSupabaseServiceConfig();

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12 sm:py-16 space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4F5544] mb-2">
          Private enquiry · No billing
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal tracking-tight text-[#252722]">
          Request a pilot
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#5A5D54] leading-relaxed">
          Share your café name, preferred package, and how to reach you. Enquiries stay private
          and never automatically enrol your outlet.
        </p>
      </div>

      {!storageConfigured && (
        <div
          role="note"
          className="border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] p-4 text-xs sm:text-sm rounded-2xl leading-relaxed"
        >
          <strong>Environment pending:</strong> Private backend enquiry storage is not yet
          connected in this deployment environment. Submitting will return a safe retry notice
          without losing your form entries.
        </div>
      )}

      <PilotForm initialPlan={params.plan} />
    </div>
  );
}
