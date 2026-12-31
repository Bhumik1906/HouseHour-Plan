"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { brandConfig } from "@/lib/brand";
import { INTRO_REPLAY_EVENT } from "@/components/opening-intro";

export function SiteFooter() {
  const pathname = usePathname();
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    queueMicrotask(() => setReducedMotion(mq.matches));
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  if (
    pathname.startsWith("/app/counter") ||
    pathname.startsWith("/claim") ||
    pathname.startsWith("/pass")
  ) {
    return null;
  }

  const isHome = pathname === "/";

  function replayIntro() {
    window.dispatchEvent(new CustomEvent(INTRO_REPLAY_EVENT));
  }

  return (
    <footer className="on-dark w-full bg-[#1B1410] text-[var(--hero-cream)] border-t border-[var(--hero-rule)]">
      <div className="hh-container py-[56px] sm:py-[64px]">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-[32px] text-[14px]">
          <div className="sm:col-span-5 space-y-[16px]">
            <BrandLogo tone="light" className="h-[21px] w-auto" />
            <p className="text-[var(--hero-muted)] leading-relaxed max-w-xs">
              Return passes and capped reward budgets for independent cafés in{" "}
              {brandConfig.city}.
            </p>
            {isHome && !reducedMotion && (
              <button
                type="button"
                onClick={replayIntro}
                className="inline-flex items-center gap-[6px] min-h-[38px] px-0 text-[13px] font-medium text-[var(--brass)] hover:text-[#F6F1E7] underline-offset-4 hover:underline transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay intro
              </button>
            )}
            {isHome && reducedMotion && (
              <p className="text-[12px] text-[var(--hero-muted)]">
                Opening animation skipped (reduced motion is on).
              </p>
            )}
          </div>

          <div className="sm:col-span-3 space-y-[12px]">
            <p className="font-semibold text-[var(--hero-cream)]">Product</p>
            <ul className="space-y-[10px] text-[var(--hero-muted)]">
              <li>
                <Link
                  href="/#interactive-demo"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  Interactive demo
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  href="/#pricing"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="sm:col-span-4 space-y-[12px]">
            <p className="font-semibold text-[var(--hero-cream)]">Workspace &amp; Help</p>
            <ul className="space-y-[10px] text-[var(--hero-muted)]">
              <li>
                <Link
                  href="/pilot?plan=automate"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  Request a pilot
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-in"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  Owner &amp; staff sign-in
                </Link>
              </li>
              <li>
                <Link
                  href="/app"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  Outlet overview
                </Link>
              </li>
              <li>
                <Link
                  href="/demo"
                  className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline"
                >
                  Standalone demo
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-[48px] pt-[24px] border-t border-[var(--hero-rule)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[12px] text-[13px] text-[var(--hero-muted)]">
          <p>
            All café names, dates, and rupee counts on the homepage are illustrative samples.
          </p>
          <p className="whitespace-nowrap">© {brandConfig.name} · {brandConfig.city}</p>
        </div>
      </div>
    </footer>
  );
}
