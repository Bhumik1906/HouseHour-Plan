"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { brandConfig } from "@/lib/brand";

const PRIMARY_LINKS = [
  { href: "/#interactive-demo", label: "Interactive demo" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
] as const;

const MENU_EXTRA_LINKS = [
  { href: "/#pricing", label: "Pricing" },
  { href: "/pilot", label: "Request a pilot" },
  { href: "/sign-in", label: "Owner & staff sign-in" },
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

  const isDarkHero = pathname === "/";

  return (
    <header
      className={`w-full relative z-40 border-b ${
        isDarkHero
          ? "on-dark bg-[var(--hero-deep)] border-[var(--hero-rule)] text-[var(--hero-cream)]"
          : "bg-[var(--bg)] border-[var(--border)] text-[var(--ink)]"
      }`}
    >
      <div className="hh-container h-16 sm:h-[76px] flex items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          className="inline-flex items-center shrink-0 min-h-[44px]"
          aria-label={`${brandConfig.name} home`}
        >
          <BrandLogo
            tone={isDarkHero ? "light" : "dark"}
            className="h-[17px] min-[360px]:h-[20px] sm:h-[23px] w-auto"
          />
        </Link>

        {/* Desktop navigation — clean V2 center links + single outlined action */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-[32px]">
          {PRIMARY_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-[14px] font-medium whitespace-nowrap transition-colors py-2 ${
                isDarkHero
                  ? "text-[var(--hero-muted)] hover:text-[var(--hero-cream)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-[16px] shrink-0">
          <Link
            href="/sign-in"
            className={`text-[14px] font-medium whitespace-nowrap transition-colors py-2 ${
              isDarkHero
                ? "text-[var(--hero-muted)] hover:text-[var(--hero-cream)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Sign in
          </Link>
          <Link
            href="/demo"
            className={`inline-flex items-center justify-center min-h-[42px] px-[20px] text-[14px] font-medium rounded-full whitespace-nowrap transition-colors border ${
              isDarkHero
                ? "border-[var(--gold)]/55 text-[var(--hero-cream)] hover:bg-[var(--gold)] hover:text-[var(--hero-deep)]"
                : "border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]"
            }`}
          >
            Try a Wednesday
          </Link>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 md:hidden shrink-0">
          <Link
            href="/demo"
            className={`inline-flex items-center justify-center min-h-[38px] px-3 text-[12px] font-semibold rounded-full whitespace-nowrap border ${
              isDarkHero
                ? "border-[var(--gold)]/55 text-[var(--gold)] hover:bg-[var(--gold)] hover:text-[var(--hero-deep)]"
                : "border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--surface)]"
            }`}
          >
            Try demo
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full ${
              isDarkHero
                ? "text-[var(--hero-cream)] hover:bg-white/10"
                : "text-[var(--ink)] hover:bg-[var(--surface)]"
            }`}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className={`md:hidden border-t px-5 py-3 ${
            isDarkHero
              ? "bg-[var(--hero-mid)] border-[var(--hero-rule)] text-[var(--hero-cream)]"
              : "bg-[var(--bg)] border-[var(--border)] text-[var(--ink)]"
          }`}
        >
          <ul
            className={`flex flex-col divide-y ${
              isDarkHero ? "divide-[var(--hero-rule)]" : "divide-[var(--border)]"
            }`}
          >
            {[...PRIMARY_LINKS, ...MENU_EXTRA_LINKS].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between min-h-[48px] text-[15px] font-medium hover:opacity-80"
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
