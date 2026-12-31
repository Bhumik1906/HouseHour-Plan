"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { brandConfig } from "@/lib/brand";

const NAV_ITEMS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#studio", label: "Studio" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/sign-in", label: "Sign in" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Hide marketing navigation on focused counter & guest pass screens.
  if (
    pathname.startsWith("/app/counter") ||
    pathname.startsWith("/claim") ||
    pathname.startsWith("/pass")
  ) {
    return null;
  }

  return (
    <header className="w-full border-b border-[var(--border)] bg-[var(--bg)] relative z-40">
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          className="inline-flex items-center shrink-0 min-h-[44px]"
          aria-label={`${brandConfig.name} home`}
        >
          <BrandLogo className="h-[17px] min-[360px]:h-[20px] sm:h-[25px] w-auto" />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive =
              !item.href.startsWith("/#") && pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium whitespace-nowrap transition-colors py-2 ${
                  isActive
                    ? "text-[var(--ink)] underline decoration-1 underline-offset-4"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/pilot"
            className="inline-flex items-center justify-center min-h-[42px] px-4 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] whitespace-nowrap transition-colors"
          >
            Request a pilot
          </Link>
        </nav>

        {/* Mobile controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 md:hidden shrink-0">
          <Link
            href="/pilot"
            className="inline-flex items-center justify-center min-h-[40px] px-2.5 sm:px-3 text-xs font-semibold rounded-sm bg-[var(--accent)] text-[var(--bg)] whitespace-nowrap"
          >
            Request pilot
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-[var(--ink)] hover:bg-[var(--surface)] rounded-sm"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="md:hidden border-t border-[var(--border)] bg-[var(--bg)] px-5 py-3"
        >
          <ul className="flex flex-col divide-y divide-[var(--border)]">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between min-h-[48px] text-base font-medium text-[var(--ink)] hover:text-[var(--accent)]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/demo"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between min-h-[48px] text-base font-semibold text-[var(--accent)]"
              >
                Try the Wednesday demo
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
