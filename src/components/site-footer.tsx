import Link from "next/link";
import { brandConfig } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-[var(--border)] bg-[var(--surface)]/60 mt-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-display text-xl text-[var(--ink)] mb-2">
              {brandConfig.name}
            </p>
            <p className="text-[var(--ink-muted)] leading-relaxed max-w-xs">
              Built for independent cafés in {brandConfig.city}. Pilot validation release{" "}
              <span className="tabular-nums font-medium text-[var(--ink)]">
                {brandConfig.releaseVersion}
              </span>
              .
            </p>
          </div>

          <div>
            <p className="font-semibold text-[var(--ink)] mb-2">Explore</p>
            <ul className="space-y-2 text-[var(--ink-muted)]">
              <li>
                <Link href="/" className="hover:text-[var(--accent)] underline-offset-4 hover:underline">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-[var(--accent)] underline-offset-4 hover:underline">
                  Proposed pricing
                </Link>
              </li>
              <li>
                <Link href="/demo" className="hover:text-[var(--accent)] underline-offset-4 hover:underline">
                  Wednesday demo (simulated)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold text-[var(--ink)] mb-2">Pilot & access</p>
            <ul className="space-y-2 text-[var(--ink-muted)]">
              <li>
                <Link href="/pilot" className="hover:text-[var(--accent)] underline-offset-4 hover:underline">
                  Request a pilot
                </Link>
              </li>
              <li>
                <Link href="/sign-in" className="hover:text-[var(--accent)] underline-offset-4 hover:underline">
                  Owner & staff sign-in
                </Link>
              </li>
              <li>
                <Link href="/app" className="hover:text-[var(--accent)] underline-offset-4 hover:underline">
                  Outlet setup workspace
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <p>
            Phase 1 validates the offer and establishes outlet access. The reward pass and reporting screens are labelled simulations.
          </p>
          <p className="whitespace-nowrap">No live billing · Proposed fees only</p>
        </div>
      </div>
    </footer>
  );
}
