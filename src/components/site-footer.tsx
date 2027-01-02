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
    <footer className="on-dark w-full bg-[#252722] text-[#F3F0E9] border-t border-[rgba(243,240,233,0.1)]">
      <div className="hh-container py-[64px] sm:py-[84px]">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-[40px] text-[14px]">
          <div className="sm:col-span-5 space-y-[16px]">
            <BrandLogo tone="light" className="text-[28px]" />
            <p className="text-[#F3F0E9]/72 leading-relaxed max-w-sm">
              Controlled, time-limited return passes and owner-approved reward budgets for
              independent cafés in {brandConfig.city}.
            </p>
            {isHome && !reducedMotion && (
              <button
                type="button"
                onClick={replayIntro}
                className="inline-flex items-center gap-[6px] min-h-[36px] text-[12.5px] font-medium text-[#C7967A] hover:text-[#F3F0E9] underline-offset-4 hover:underline transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay opening
              </button>
            )}
          </div>

          <div className="sm:col-span-2 space-y-[12px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3F0E9]/50">
              Product
            </p>
            <ul className="space-y-[10px] text-[#F3F0E9]/82">
              <li><Link href="/#product" className="hover:text-[#F3F0E9] transition-colors">Overview</Link></li>
              <li><Link href="/#how-it-works" className="hover:text-[#F3F0E9] transition-colors">How it works</Link></li>
              <li><Link href="/#budget-engine" className="hover:text-[#F3F0E9] transition-colors">Reward budget</Link></li>
              <li><Link href="/#reporting" className="hover:text-[#F3F0E9] transition-colors">Reporting</Link></li>
              <li><Link href="/#calculator" className="hover:text-[#F3F0E9] transition-colors">ROI calculator</Link></li>
            </ul>
          </div>

          <div className="sm:col-span-2 space-y-[12px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3F0E9]/50">
              Offer
            </p>
            <ul className="space-y-[10px] text-[#F3F0E9]/82">
              <li><Link href="/#studio" className="hover:text-[#F3F0E9] transition-colors">Studio</Link></li>
              <li><Link href="/#pricing" className="hover:text-[#F3F0E9] transition-colors">Pricing</Link></li>
              <li><Link href="/#faq" className="hover:text-[#F3F0E9] transition-colors">FAQ</Link></li>
              <li><Link href="/pilot?plan=automate" className="hover:text-[#F3F0E9] transition-colors">Pilot enquiry</Link></li>
            </ul>
          </div>

          <div className="sm:col-span-3 space-y-[12px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3F0E9]/50">
              Workspace &amp; Legal
            </p>
            <ul className="space-y-[10px] text-[#F3F0E9]/82">
              <li><Link href="/sign-in" className="hover:text-[#F3F0E9] transition-colors">Workspace sign-in</Link></li>
              <li><Link href="/demo" className="hover:text-[#F3F0E9] transition-colors">Interactive demo</Link></li>
              <li><Link href="/app" className="hover:text-[#F3F0E9] transition-colors">Outlet overview</Link></li>
              <li><Link href="/privacy" className="hover:text-[#F3F0E9] transition-colors">Privacy policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#F3F0E9] transition-colors">Terms summary</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-[56px] pt-[24px] border-t border-[rgba(243,240,233,0.1)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[12px] text-[12.5px] text-[#F3F0E9]/55">
          <p>
            All café names, dates, and rupee counts on public pages are illustrative examples.
          </p>
          <p className="whitespace-nowrap">© {brandConfig.name} · {brandConfig.city} · IST</p>
        </div>
      </div>
    </footer>
  );
}
