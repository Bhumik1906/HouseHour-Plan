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
    <footer className="on-dark w-full bg-[var(--hero-deep)] text-[var(--hero-cream)] border-t border-[var(--hero-rule)]">
      <div className="hh-container py-[56px] sm:py-[64px]">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-[32px] text-[14px]">
          <div className="sm:col-span-5 space-y-[16px]">
            <BrandLogo tone="light" className="h-[22px] w-auto" />
            <p className="text-[var(--hero-muted)] leading-relaxed max-w-xs">
              Return passes and reward budget control for independent cafés in{" "}
              {brandConfig.city}.
            </p>
          </div>

          <div className="sm:col-span-3 space-y-[12px]">
            <p className="font-semibold text-[var(--hero-cream)]">Product</p>
            <ul className="space-y-[10px] text-[var(--hero-muted)]">
              <li>
                <Link href="/#interactive-demo" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  Interactive demo
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="sm:col-span-4 space-y-[12px]">
            <p className="font-semibold text-[var(--hero-cream)]">Workspace</p>
            <ul className="space-y-[10px] text-[var(--hero-muted)]">
              <li>
                <Link href="/pilot" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  Request a pilot
                </Link>
              </li>
              <li>
                <Link href="/sign-in" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  Owner &amp; staff sign-in
                </Link>
              </li>
              <li>
                <Link href="/app" className="hover:text-[var(--hero-cream)] underline-offset-4 hover:underline">
                  Outlet overview
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-[48px] pt-[24px] border-t border-[var(--hero-rule)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[12px] text-[13px] text-[var(--hero-muted)]">
          <p>
            Public demo uses fictional data only. Signed-in accounts never display simulated figures.
          </p>
          <p className="whitespace-nowrap">
            © {brandConfig.name} · Rewards funded separately
          </p>
        </div>
      </div>
    </footer>
  );
}
