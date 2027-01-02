"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Hero3DScene } from "@/components/hero-3d-scene";
import { MagneticWrap } from "@/components/motion-primitives";

/**
 * Ultra-minimal, zero-lag HouseHour editorial hero.
 * Zero WebGL/CPU loops — pure GPU-composited glass cards, CSS 3D flip & parallax.
 */
export function HeroSection() {
  const [flipped, setFlipped] = useState(false);

  return (
    <section
      aria-label="HouseHour — Quiet-hour return passes for independent cafés"
      className="relative w-full overflow-hidden bg-[#F4F1EA] text-[#252722]"
    >
      {/* Quiet architectural warm column split */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[50%] bg-[#EDE9E0]/60 border-l border-[#DFD9CF]/70"
      />

      <div className="hh-container relative z-10 py-[44px] sm:py-[64px] lg:py-[88px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[40px] lg:gap-[32px] items-center">
          {/* LEFT: Calm, minimal headline + one supporting sentence + clean CTAs */}
          <div className="lg:col-span-6 space-y-[22px] sm:space-y-[26px]">
            <p className="inline-flex items-center gap-[8px] text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#4E5642]">
              <span className="h-[5px] w-[5px] rounded-full bg-[#A87153]" aria-hidden="true" />
              Quiet-hour return passes · Vadodara
            </p>

            <h1 className="font-display type-hero text-[#252722]">
              See you
              <br />
              <em className="italic text-[#87533B]">Wednesday.</em>
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#5A5D54] max-w-[42ch]">
              Bring today’s guests back when your café is quiet. You set the reward,
              cap the budget, and confirm redemptions at the counter.
            </p>

            <div className="flex flex-wrap items-center gap-[12px] pt-[6px]">
              <MagneticWrap>
                <Link
                  href="/pilot?plan=automate"
                  className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[50px] px-[26px] rounded-full bg-[#252722] text-[#FBFAF7] text-[14.5px] font-semibold hover:bg-[#382F28]"
                >
                  Request a pilot
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </MagneticWrap>
              <Link
                href="/#product"
                className="hh-press inline-flex items-center justify-center min-h-[50px] px-[22px] rounded-full hh-glass-light text-[#252722] text-[14.5px] font-medium hover:border-[#252722]/30"
              >
                Explore the demo
              </Link>
            </div>
          </div>

          {/* RIGHT: Zero-lag layered glass card showcase with CSS 3D flip & parallax */}
          <div className="lg:col-span-6">
            <Hero3DScene flipped={flipped} onToggleFlip={() => setFlipped((v) => !v)} />
          </div>
        </div>
      </div>
    </section>
  );
}
