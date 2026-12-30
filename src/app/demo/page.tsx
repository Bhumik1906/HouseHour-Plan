import type { Metadata } from "next";
import { WednesdayDemo } from "@/components/wednesday-demo";

export const metadata: Metadata = {
  title: "Wednesday Demo (Simulated)",
  description:
    "Interactive five-step HouseHour Wednesday return offer simulation using fictional cafés and fixed January 2027 dates.",
};

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
          Interactive walkthrough · No sign-in required
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink)]">
          The Wednesday demo
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Switch between two fictional Vadodara cafés, shift perspectives, advance the simulated
          clock and inspect how a ₹1,200 cap stays safe.
        </p>
      </div>

      <WednesdayDemo />
    </div>
  );
}
