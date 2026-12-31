"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { brandConfig } from "@/lib/brand";

export function SiteFooter() {
  const pathname = usePathname();
  if (
    pathname.startsWith("/app/counter") ||
    pathname.startsWith("/claim") ||
    pathname.startsWith("/pass")
  ) {
    return null;
  }

  return (
    <footer className="w-full border-t border-[var(--border)] bg-[var(--surface-soft)] mt-20">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
          <div>
            <BrandLogo className="h-[22px] w-auto mb-3" />
            <p className="text-[var(--ink-muted)] leading-relaxed max-w-xs">
              Built for independent cafés in {brandConfig.city}. Release{" "}
              <span className="tabular-nums font-semibold text-[var(--ink)]">
                {brandConfig.releaseVersion}
              </span>
              .
            </p>
          </div>

          <div>
            <p className="font-semibold text-[var(--ink)] mb-3">Explore</p>
            <ul className="space-y-2 text-[var(--ink-muted)]">
              <li>
                <Link href="/#how-it-works" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/#studio" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  Studio storyboard
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/demo" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  Wednesday demo (simulated)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold text-[var(--ink)] mb-3">Workspace</p>
            <ul className="space-y-2 text-[var(--ink-muted)]">
              <li>
                <Link href="/pilot" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  Request a pilot
                </Link>
              </li>
              <li>
                <Link href="/sign-in" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  Owner &amp; staff sign-in
                </Link>
              </li>
              <li>
                <Link href="/app" className="hover:text-[var(--ink)] underline-offset-4 hover:underline">
                  Outlet overview
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <p>
            Public demo uses fictional data only. Authenticated accounts never contain simulated metrics.
          </p>
          <p className="whitespace-nowrap">No live billing · Proposed fees per 30 days</p>
        </div>
      </div>
    </footer>
  );
}
