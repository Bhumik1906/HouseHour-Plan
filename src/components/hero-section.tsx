"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { OpeningIntro } from "@/components/opening-intro";
import { InteractivePassCard } from "@/components/interactive-pass-card";

/**
 * See You Wednesday — Full-bleed photographic café table hero.
 *
 * Single semantic DOM tree shared across mobile (390×844) and desktop (1280–1920):
 * - One <h1>, one proposition, one CTA pair, one interactive return pass.
 * - Separate portrait & landscape table photographs via <picture>.
 */
export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);
  const [introEntering, setIntroEntering] = useState(false);
  const [pointerOffset, setPointerOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !heroRef.current) return;
      const r = heroRef.current.getBoundingClientRect();
      if (r.height <= 0) return;
      const nx = (e.clientX / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      setPointerOffset({
        x: Math.max(-7, Math.min(7, nx * 6.5)),
        y: Math.max(-5, Math.min(5, ny * 4.5)),
      });
    };

    const el = heroRef.current;
    el?.addEventListener("pointermove", handleMove, { passive: true });
    return () => el?.removeEventListener("pointermove", handleMove);
  }, []);

  function handleTryWednesday() {
    window.dispatchEvent(new CustomEvent("hh:demo-view", { detail: { role: "owner" } }));
  }

  return (
    <section
      ref={heroRef}
      aria-label="HouseHour — See you Wednesday"
      className="on-dark relative w-full overflow-hidden bg-[#1B1410] text-[var(--hero-cream)]"
    >
      {/* Full-bleed café table photograph (separate portrait & landscape crops) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{
          transform: `translate3d(${pointerOffset.x.toFixed(1)}px, ${pointerOffset.y.toFixed(1)}px, 0) scale(1.025)`,
          transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <picture>
          <source
            media="(max-width: 767px)"
            srcSet="/images/hero-table-mobile.webp"
            type="image/webp"
          />
          <img
            src="/images/hero-table-desktop.webp"
            alt="Warm worn oak café table in golden late-afternoon window light, with an iced cold coffee on a dark stoneware saucer, a faint coffee ring, and a hand reaching for the glass"
            width={1600}
            height={900}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover object-center md:object-[62%_38%]"
          />
        </picture>

        {/* Controlled local scrims preserving sunlit wood & glass while ensuring AA contrast */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(27,20,16,0.78) 0%, rgba(27,20,16,0.52) 42%, rgba(27,20,16,0.08) 70%, rgba(27,20,16,0.22) 100%), linear-gradient(180deg, rgba(27,20,16,0.44) 0%, rgba(27,20,16,0.05) 32%, rgba(27,20,16,0.18) 62%, rgba(27,20,16,0.82) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="md:hidden absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(27,20,16,0.82) 0%, rgba(27,20,16,0.62) 38%, rgba(27,20,16,0.16) 62%, rgba(27,20,16,0.42) 100%)",
          }}
        />
      </div>

      {/* Branded 1.1s first-visit opening animation (SVG/CSS only, fail-open) */}
      <OpeningIntro
        onPhaseChange={(phase) => {
          setIntroEntering(phase === "handoff" || phase === "settle");
        }}
      />

      {/* Single semantic foreground layout across phone and desktop */}
      <div className="hh-container relative z-10 min-h-[100svh] md:min-h-[680px] md:h-[min(100svh,880px)] flex flex-col justify-between md:justify-end pt-[82px] pb-[26px] md:pt-[108px] md:pb-[48px] gap-[24px]">
        <div className="flex flex-col flex-1 justify-between md:flex-none md:grid md:grid-cols-12 md:gap-[24px] md:items-end w-full">
          {/* Editorial headline + proposition + actions */}
          <div className="md:col-span-7 space-y-[14px] md:space-y-[20px] pt-[6px] md:pt-0 md:pb-[8px]">
            <h1 className="font-display type-hero font-normal text-[#F6F1E7] drop-shadow-[0_4px_24px_rgba(27,20,16,0.55)]">
              See you
              <br />
              Wednesday
              <span className="text-[var(--accent-bright)]">.</span>
            </h1>
            <p className="text-[15px] md:text-[17px] lg:text-[19px] leading-[1.48] md:leading-[1.52] text-[#F6F1E7]/92 max-w-[34ch] md:max-w-[46ch] drop-shadow-[0_2px_12px_rgba(27,20,16,0.55)]">
              Give today’s guests a reason to come back when your café is quiet. You choose the
              reward and set the spending limit.
            </p>
            <div className="flex flex-wrap items-center gap-[14px] md:gap-[20px] pt-[4px]">
              <Link
                href="/#interactive-demo"
                onClick={handleTryWednesday}
                className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[48px] md:min-h-[52px] px-[22px] md:px-[28px] rounded-full bg-[#F6F1E7] text-[#211B17] text-[15px] font-semibold hover:bg-[var(--brass)] shadow-[0_12px_28px_-10px_rgba(27,20,16,0.5)]"
              >
                Try a Wednesday
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#pricing"
                className="hh-link-underline inline-flex items-center min-h-[44px] md:min-h-[48px] px-[12px] md:px-[6px] rounded-full md:rounded-none bg-[#1B1410]/55 md:bg-transparent text-[14px] md:text-[15px] font-medium text-[#F6F1E7] drop-shadow-[0_1px_8px_rgba(27,20,16,0.85)]"
              >
                See pricing
              </a>
            </div>
          </div>

          {/* Separate tactile Return Pass resting across the sunlit oak patch */}
          <div className="md:col-span-5 flex justify-center md:justify-end pt-[8px] md:pt-0 md:pb-[4px] lg:pb-[18px]">
            <div className="w-full max-w-[346px] md:max-w-[428px]">
              <InteractivePassCard entering={introEntering} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
