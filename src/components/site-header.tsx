"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { brandConfig } from "@/lib/brand";

const NAV_ITEMS = [
  { href: "/#example", label: "Example" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/demo", label: "Wednesday demo" },
  { href: "/pilot", label: "Request pilot" },
  { href: "/sign-in", label: "Owner sign-in" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="w-full border-b border-[var(--border)] bg-[var(--bg)] relative z-40">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-baseline gap-2.5 whitespace-nowrap shrink-0 min-h-[44px] py-2"
          aria-label={`${brandConfig.name} home`}
        >
          <span className="font-display text-2xl font-medium tracking-tight text-[var(--ink)]">
            {brandConfig.name}
          </span>
          <span className="hidden sm:inline text-xs font-medium text-[var(--ink-muted)] tracking-wide">
            {brandConfig.city}
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive =
              !item.href.startsWith("/#") &&
              pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium whitespace-nowrap transition-colors py-2 ${
                  isActive
                    ? "text-[var(--accent)] underline decoration-1 underline-offset-4"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/demo"
            className="inline-flex items-center justify-center min-h-[40px] px-3 text-xs font-semibold rounded-sm bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)] whitespace-nowrap"
          >
            Demo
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
          className="md:hidden border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3"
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
          </ul>
        </nav>
      )}
    </header>
  );
}
