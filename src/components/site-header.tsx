"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { brandConfig } from "@/lib/brand";

const PRIMARY_LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#studio", label: "Studio" },
  { href: "/#faq", label: "FAQ" },
] as const;

const MOBILE_EXTRA_LINKS = [
  { href: "/#budget-engine", label: "Budget engine" },
  { href: "/#reporting", label: "Reporting" },
  { href: "/#calculator", label: "ROI calculator" },
  { href: "/sign-in", label: "Sign in" },
  { href: "/pilot?plan=automate", label: "Request a pilot" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [readPct, setReadPct] = useState(0);

  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setReadPct(Math.min(100, Math.round((y / max) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (
    pathname.startsWith("/app/counter") ||
    pathname.startsWith("/claim") ||
    pathname.startsWith("/pass")
  ) {
    return null;
  }

  return (
    <header
      className={`sticky top-0 w-full z-40 transition-all duration-250 border-b ${
        scrolled || !isHome
          ? "hh-glass-light border-[var(--border)]"
          : "bg-[#F3F0E9]/92 border-transparent"
      }`}
    >
      {brandConfig.isPreview && (
        <div
          role="note"
          className="w-full bg-[var(--warn-bg)] border-b border-[var(--warn-border)] text-[var(--warn-ink)] text-[11px] sm:text-xs font-medium px-4 py-1 text-center"
        >
          Preview environment — isolated test data only.
        </div>
      )}

      <div className="hh-container">
        <div className="h-[64px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          <Link
            href="/"
            className="inline-flex items-center shrink-0 min-h-[44px]"
            aria-label={`${brandConfig.name} home`}
          >
            <BrandLogo tone="dark" className="text-[23px] sm:text-[26px]" />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-[26px] xl:gap-[32px]">
            {PRIMARY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[13.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] whitespace-nowrap transition-colors py-2 hh-link-underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-[18px] shrink-0">
            <Link
              href="/sign-in"
              className="text-[13.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] whitespace-nowrap transition-colors py-2 hh-link-underline"
            >
              Sign in
            </Link>
            <Link
              href="/pilot?plan=automate"
              className="hh-press inline-flex items-center justify-center min-h-[40px] px-[20px] text-[13.5px] font-semibold rounded-full whitespace-nowrap bg-[var(--espresso)] text-[#FBFAF7] hover:bg-[var(--ink)]"
            >
              Request a pilot
            </Link>
          </div>

          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            <Link
              href="/pilot?plan=automate"
              className="hh-press inline-flex items-center justify-center min-h-[38px] px-3.5 text-[12.5px] font-semibold rounded-full whitespace-nowrap bg-[var(--espresso)] text-[#FBFAF7]"
            >
              <span className="min-[390px]:hidden">Pilot</span>
              <span className="hidden min-[390px]:inline">Request a pilot</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="lg:hidden mx-4 mb-3 rounded-[16px] px-5 py-2 bg-[var(--surface-raised)] border border-[var(--border)] shadow-[0_20px_44px_-20px_rgba(37,39,34,0.22)]"
        >
          <ul className="flex flex-col divide-y divide-[var(--border)]">
            {[...PRIMARY_LINKS, ...MOBILE_EXTRA_LINKS].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between min-h-[48px] text-[15px] font-medium text-[var(--ink)] hover:text-[var(--clay-deep)]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {isHome && (
        <div
          aria-hidden="true"
          className="h-[1.5px] w-full bg-transparent pointer-events-none"
        >
          <div
            className="h-full bg-[#A87153] transition-[width] duration-75 ease-out"
            style={{ width: `${readPct}%` }}
          />
        </div>
      )}
    </header>
  );
}
