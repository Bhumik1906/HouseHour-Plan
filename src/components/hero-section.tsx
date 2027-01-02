"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Rotate3d } from "lucide-react";
import { Hero3DScene } from "@/components/hero-3d-scene";
import { MagneticWrap } from "@/components/motion-primitives";

/**
 * HOUSEHOUR — Studio 3D Editorial Hero
 * Combines expressive editorial typography on the left with a live Three.js
 * studio café scene on the right (espresso cup, quiet-hour clock, curling
 * paid receipt morphing into a frosted glass return pass, budget slab).
 */
export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const el = heroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, rect.height);
      const raw = Math.max(0, Math.min(1, -rect.top / (total * 0.78)));
      setScrollProgress(raw);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      ref={heroRef}
      aria-label="HouseHour — Quiet-hour return passes for independent cafés"
      className="relative w-full overflow-hidden bg-[#F4F1EA] text-[#252722] border-b border-[var(--border)]"
    >
      {/* Subtle architectural warm studio ground with gentle depth split */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-y-0 right-0 w-full lg:w-[52%] bg-[#ECE7DE]/80 border-l border-[#DFD9CF]/80"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 75% 65% at 55% 42%, rgba(251,250,247,0.75) 0%, rgba(236,231,222,0.1) 70%)",
          }}
        />
      </div>

      <div className="hh-container relative z-10 py-[36px] sm:py-[52px] lg:py-[68px] flex flex-col justify-between gap-[32px] lg:gap-[40px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[28px] lg:gap-[24px] items-center">
          {/* LEFT (5 cols): Expressive headline, concise copy, clear CTAs */}
          <div className="lg:col-span-5 space-y-[22px] sm:space-y-[26px]">
            <p className="inline-flex items-center gap-[8px] px-[12px] py-[5px] rounded-full bg-[#FBFAF7]/90 border border-[#DFD9CF] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4E5642]">
              <span className="h-[6px] w-[6px] rounded-full bg-[#A87153]" aria-hidden="true" />
              Independent cafés · Vadodara
            </p>

            <h1 className="font-display type-hero text-[#252722]">
              See you
              <br />
              <em className="italic text-[#87533B]">Wednesday.</em>
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.58] text-[#5A5D54] max-w-[42ch]">
              HouseHour helps independent cafés bring customers back during quieter hours
              using controlled return passes and owner-approved reward budgets.
            </p>

            <div className="flex flex-wrap items-center gap-[12px] pt-[4px]">
              <MagneticWrap>
                <Link
                  href="/pilot?plan=automate"
                  className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[50px] px-[26px] rounded-full bg-[#252722] text-[#FBFAF7] text-[14.5px] font-semibold hover:bg-[#3B3028] shadow-[0_14px_30px_-14px_rgba(37,39,34,0.45)]"
                >
                  Request a pilot
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </MagneticWrap>
              <Link
                href="/#product"
                className="hh-press inline-flex items-center justify-center min-h-[50px] px-[22px] rounded-full border border-[#C2B9AA] bg-[#FBFAF7]/85 text-[#252722] text-[14.5px] font-medium hover:border-[#252722]"
              >
                Explore the demo
              </Link>
            </div>

            <div className="pt-[6px] flex flex-wrap gap-x-[16px] gap-y-[6px] text-[12.5px] text-[#5A5D54]">
              <span>No guest app or phone number</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C2B9AA]">·</span>
              <span>No POS dependency</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C2B9AA]">·</span>
              <span>No billing on enquiry</span>
            </div>
          </div>

          {/* RIGHT (7 cols): Live Three.js Studio 3D Scene */}
          <div className="lg:col-span-7 flex flex-col items-center gap-[12px]">
            <Hero3DScene scrollProgress={scrollProgress} flipped={flipped} />

            {/* Clean single-line glass control pill seated BELOW the 3D plinth (zero overlap) */}
            <div className="flex items-center justify-center gap-[10px] px-[14px] py-[7px] rounded-full hh-glass-light whitespace-nowrap">
              <span className="text-[11.5px] font-medium text-[#5A5D54] hidden sm:inline">
                Interactive 3D · Move cursor or scroll
              </span>
              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                className="hh-press inline-flex items-center gap-[6px] min-h-[34px] px-[14px] rounded-full bg-[#252722] text-[#FBFAF7] text-[12px] font-semibold hover:bg-[#3B3028] whitespace-nowrap"
              >
                <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                {flipped ? "Show offer front" : "Flip 3D pass"}
              </button>
              <Link
                href="/?view=guest#product"
                className="text-[12px] font-semibold text-[#87533B] hover:underline underline-offset-4 whitespace-nowrap px-[4px]"
              >
                Guest view →
              </Link>
            </div>
          </div>
        </div>

        {/* Minimal bottom editorial rail */}
        <div className="pt-[16px] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-[12px] text-[11px] font-medium uppercase tracking-[0.14em] text-[#73756C]">
          <span>Receipt → 90s invite → Return pass → Ledger · IST</span>
          <span className="tabular-nums">Approved = Spent + Reserved + Available</span>
        </div>
      </div>
    </section>
  );
}
