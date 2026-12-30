import type { Metadata } from "next";
import { PilotForm } from "@/components/pilot-form";

export const metadata: Metadata = {
  title: "Request a Pilot",
  description:
    "Request a HouseHour pilot for your independent café. No billing, no automatic enrolment, private storage.",
};

export default async function PilotPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
          Private enquiry · No billing
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink)]">
          Request a pilot
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Share your café name and how to reach you. Enquiries are stored privately and never
          shown publicly or to other café owners or staff.
        </p>
      </div>

      <PilotForm initialPlan={params.plan} />
    </div>
  );
}
