"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { brandConfig } from "@/lib/brand";

const PRIMARY_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
] as const;

const MENU_EXTRA_LINKS = [
  { href: "/#interactive-demo", label: "Try a Wednesday" },
  { href: "/#faq", label: "FAQ" },
  { href: "/pilot?plan=automate", label: "Request a pilot" },
  { href: "/sign-in", label: "Sign in" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === "/";

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  // Hide marketing navigation on focused counter & guest pass screens.
  if (
    pathname.startsWith("/app/counter") ||
    pathname.startsWith("/claim") ||
    pathname.startsWith("/pass")
  ) {
    return null;
  }

  // On the homepage, float cleanly over the warm café photograph with one
  // restrained dark glass pill; transition cleanly to opaque espresso/paper on scroll.
  const onPhoto = isHome && !scrolled;

  return (
    <header
      className={`w-full z-40 transition-colors duration-200 ${
        isHome
          ? `fixed top-0 left-0 right-0 ${
              onPhoto
                ? "on-dark text-[var(--hero-cream)] pt-2 sm:pt-3"
                : "on-dark bg-[#1B1410]/95 border-b border-[var(--hero-rule)] text-[var(--hero-cream)]"
            }`
          : "sticky top-0 bg-[var(--bg)]/95 border-b border-[var(--border)] text-[var(--ink)]"
      }`}
      style={
        isHome && !onPhoto
          ? { backdropFilter: "blur(10px)" }
          : undefined
      }
    >
      <div className="hh-container">
        <div
          className={`h-[56px] sm:h-[64px] flex items-center justify-between gap-2 sm:gap-4 transition-all duration-200 ${
            onPhoto
              ? "hh-glass-dark rounded-full px-4 sm:px-6 border border-[#F6F1E7]/16"
              : ""
          }`}
        >
          <Link
            href="/"
            className="inline-flex items-center shrink-0 min-h-[44px]"
            aria-label={`${brandConfig.name} home`}
          >
            <BrandLogo
              tone={isHome ? "light" : "dark"}
              className="h-[17px] min-[360px]:h-[19px] sm:h-[21px] w-auto"
            />
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-[28px]">
            {PRIMARY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[14px] font-medium whitespace-nowrap transition-colors py-2 hh-link-underline ${
                  isHome
                    ? "text-[#F6F1E7]/90 hover:text-[#F6F1E7]"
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
              className={`text-[14px] font-medium whitespace-nowrap transition-colors py-2 hh-link-underline ${
                isHome
                  ? "text-[#F6F1E7]/90 hover:text-[#F6F1E7]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              Sign in
            </Link>
            <Link
              href="/#interactive-demo"
              className={`hh-press inline-flex items-center justify-center min-h-[40px] px-[20px] text-[14px] font-semibold rounded-full whitespace-nowrap ${
                isHome
                  ? "bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--brass-light,var(--brass))]"
                  : "bg-[var(--ink)] text-[var(--bg)] hover:bg-[var(--accent)]"
              }`}
            >
              Try a Wednesday
            </Link>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-1.5 md:hidden shrink-0">
            <Link
              href="/#interactive-demo"
              className={`hh-press inline-flex items-center justify-center min-h-[36px] px-3.5 text-[12px] font-semibold rounded-full whitespace-nowrap ${
                isHome
                  ? "bg-[var(--bg)] text-[var(--ink)]"
                  : "bg-[var(--ink)] text-[var(--bg)]"
              }`}
            >
              Try it
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full ${
                isHome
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
      </div>

      {/* Mobile navigation drawer */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className={`md:hidden mt-2 mx-4 rounded-[18px] border px-5 py-2 shadow-lg ${
            isHome
              ? "bg-[#1B1410]/96 border-[var(--hero-rule)] text-[var(--hero-cream)]"
              : "bg-[var(--surface-raised)] border-[var(--border)] text-[var(--ink)]"
          }`}
        >
          <ul
            className={`flex flex-col divide-y ${
              isHome ? "divide-[var(--hero-rule)]" : "divide-[var(--border)]"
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
