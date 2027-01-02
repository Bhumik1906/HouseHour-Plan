"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Rotate3d } from "lucide-react";

interface HeroGlassShowcaseProps {
  flipped: boolean;
  onToggleFlip: () => void;
}

/**
 * Lightweight, zero-WebGL layered glass showcase for the HouseHour hero.
 * Uses pure GPU-composited CSS `transform: translate3d(...)` and CSS 3D flip
 * so it runs at a silky 60 FPS with virtually zero CPU/battery usage.
 */
export function Hero3DScene({ flipped, onToggleFlip }: HeroGlassShowcaseProps) {
  const [scrollY, setScrollY] = useState(0);
  const [ptr, setPtr] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) return;

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setScrollY(Math.min(420, window.scrollY));
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || window.innerWidth < 1024) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setPtr({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div
      className="relative w-full max-w-[540px] mx-auto min-h-[380px] sm:min-h-[430px] flex flex-col items-center justify-center py-[20px] select-none"
      aria-label="Layered glass preview showing a paid bill receipt, quiet-hour return pass, and reward budget"
    >
      {/* Subtle soft ambient warm backdrops (pure CSS radial, zero GPU cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[18px] -right-[16px] w-[220px] h-[220px] rounded-full opacity-55"
        style={{
          background: "radial-gradient(circle, rgba(168,113,83,0.18) 0%, transparent 70%)",
          transform: `translate3d(${(ptr.x * -10).toFixed(1)}px, ${(scrollY * 0.08).toFixed(1)}px, 0)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[0px] -left-[20px] w-[210px] h-[210px] rounded-full opacity-50"
        style={{
          background: "radial-gradient(circle, rgba(109,117,94,0.18) 0%, transparent 70%)",
          transform: `translate3d(${(ptr.x * 8).toFixed(1)}px, ${(scrollY * -0.06).toFixed(1)}px, 0)`,
        }}
      />

      {/* Layer 1 (Back-left): Translucent paper receipt */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute left-[6px] top-[14px] w-[188px] hh-receipt-edge hh-glass-light rounded-t-[10px] px-[16px] pt-[15px] pb-[18px] text-[#252722]"
        style={{
          transform: `translate3d(${(ptr.x * -6).toFixed(1)}px, ${(scrollY * -0.05 + ptr.y * -4).toFixed(1)}px, 0) rotate(-5.5deg)`,
          transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#5A5D54]">
          Paid bill · Sample
        </p>
        <div className="border-t border-dashed border-[#C2B9AA] my-[8px]" />
        <div className="space-y-[4px] font-mono text-[10.5px] tabular-nums">
          <div className="flex justify-between">
            <span>2× Cold coffee</span>
            <span>₹360</span>
          </div>
          <div className="flex justify-between text-[#5A5D54]">
            <span>Mon · 4:15 pm</span>
            <span>PAID</span>
          </div>
        </div>
        <div className="border-t border-dashed border-[#C2B9AA] mt-[8px] pt-[7px] font-mono text-[9.5px] font-semibold text-[#4E5642]">
          90s invite ready →
        </div>
      </div>

      {/* Layer 2 (Back-right): Quiet-hour frosted clock pill */}
      <div
        className="hidden sm:flex items-center gap-[8px] absolute right-[8px] top-[26px] z-20 px-[14px] py-[9px] rounded-full hh-glass-light text-[#252722]"
        style={{
          transform: `translate3d(${(ptr.x * 8).toFixed(1)}px, ${(scrollY * -0.09 + ptr.y * -5).toFixed(1)}px, 0)`,
          transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <span className="h-[22px] w-[22px] rounded-full bg-[#4E5642]/12 flex items-center justify-center text-[#4E5642]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="font-mono text-[11px] font-semibold tabular-nums">Wed · 2–5 pm IST</span>
      </div>

      {/* Layer 3 (Center): Real CSS 3D Flipping Frosted Glass Return Pass */}
      <div
        className="hh-flip-scene relative z-10 w-full max-w-[392px]"
        style={{
          transform: `translate3d(${(ptr.x * 5).toFixed(1)}px, ${(scrollY * -0.07 + ptr.y * 4).toFixed(1)}px, 0)`,
          transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div
          className="hh-flip-card w-full grid"
          data-flipped={flipped ? "true" : "false"}
        >
          {/* Front face */}
          <article className="hh-flip-face col-start-1 row-start-1 hh-glass-light hh-card-hover rounded-[22px] p-[24px] sm:p-[28px] space-y-[16px] text-[#252722]">
            <div className="flex items-center justify-between gap-[10px]">
              <span className="px-[10px] py-[4px] rounded-full bg-[#E6E9E0] text-[11px] font-semibold text-[#4E5642] tabular-nums">
                Wed · 2–5 pm IST
              </span>
              <span className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#73756C]">
                Sample pass
              </span>
            </div>

            <div>
              <p className="text-[12px] text-[#5A5D54]">Alkapuri Roast House · Illustrative</p>
              <h2 className="font-display text-[32px] sm:text-[36px] leading-[1.05] text-[#252722] mt-[4px]">
                One mini brownie
                <br />
                <em className="italic text-[#87533B]">with two cold coffees.</em>
              </h2>
            </div>

            <div className="border-t border-dashed border-[#C2B9AA]" />

            <div className="flex items-center justify-between gap-[10px]">
              <Link
                href="/?view=guest#product"
                className="hh-press inline-flex items-center gap-[6px] min-h-[38px] px-[16px] rounded-full bg-[#252722] text-[#FBFAF7] text-[12.5px] font-semibold hover:bg-[#382F28] whitespace-nowrap"
              >
                Open guest view
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onToggleFlip}
                className="inline-flex items-center gap-[5px] min-h-[38px] px-[10px] rounded-full text-[12.5px] font-medium text-[#5A5D54] hover:text-[#252722] whitespace-nowrap"
              >
                <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                Flip card
              </button>
            </div>
          </article>

          {/* Back face */}
          <article className="hh-flip-face hh-flip-back col-start-1 row-start-1 hh-glass-dark rounded-[22px] p-[24px] sm:p-[28px] flex flex-col justify-between gap-[14px] text-[#F4F1EA]">
            <div className="space-y-[12px]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-[0.12em] text-[#C7967A]">
                  Counter conditions
                </span>
                <span className="font-mono text-[#F4F1EA]/60 tabular-nums">SAMPLE</span>
              </div>
              <ul className="space-y-[9px] text-[13.5px] leading-snug text-[#F4F1EA]/88">
                <li className="flex gap-[8px]">
                  <CheckCircle2 className="h-4 w-4 text-[#B8C0A8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Two paid cold coffees on one bill between 2–5 pm IST.</span>
                </li>
                <li className="flex gap-[8px]">
                  <CheckCircle2 className="h-4 w-4 text-[#B8C0A8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Single-use browser pass — no app or phone number.</span>
                </li>
                <li className="flex gap-[8px]">
                  <CheckCircle2 className="h-4 w-4 text-[#B8C0A8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Unused passes release ₹20 back to budget once.</span>
                </li>
              </ul>
            </div>

            <div className="pt-[12px] border-t border-dashed border-[rgba(244,241,234,0.2)] flex items-center justify-between">
              <button
                type="button"
                onClick={onToggleFlip}
                className="hh-press inline-flex items-center gap-[5px] min-h-[36px] px-[14px] rounded-full bg-[#F4F1EA] text-[#252722] text-[12.5px] font-semibold"
              >
                <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                Back to front
              </button>
              <span className="font-mono text-[10.5px] text-[#F4F1EA]/60">SAMPLE-ALKA</span>
            </div>
          </article>
        </div>
      </div>

      {/* Layer 4 (Front-right): Floating Dark Glass Reward Budget Chip */}
      <div
        className="mt-[14px] sm:mt-0 sm:self-end sm:-mt-[18px] sm:mr-[10px] z-20 w-full max-w-[300px] hh-glass-dark hh-card-hover rounded-[16px] px-[18px] py-[13px] space-y-[9px] text-[#F4F1EA]"
        style={{
          transform: `translate3d(${(ptr.x * 10).toFixed(1)}px, ${(scrollY * -0.11 + ptr.y * 6).toFixed(1)}px, 0)`,
          transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div className="flex items-center justify-between text-[10.5px] font-semibold">
          <span className="text-[#F4F1EA]/65 uppercase tracking-[0.1em]">Budget · Sample</span>
          <span className="font-mono text-[#F4F1EA] tabular-nums">₹1,200 cap</span>
        </div>
        <div className="w-full h-[5px] rounded-full bg-[#F4F1EA]/14 overflow-hidden flex">
          <div className="h-full bg-[#F4F1EA]" style={{ width: "66.6%" }} />
          <div className="h-full bg-[#A87153]" style={{ width: "25%" }} />
          <div className="h-full bg-[#777D69]" style={{ width: "8.4%" }} />
        </div>
        <div className="grid grid-cols-3 gap-[8px] text-[10.5px] tabular-nums">
          <div>
            <span className="block text-[#F4F1EA]/55">Spent</span>
            <strong>₹800</strong>
          </div>
          <div>
            <span className="block text-[#F4F1EA]/55">Reserved</span>
            <strong className="text-[#DDA98E]">₹300</strong>
          </div>
          <div className="text-right">
            <span className="block text-[#F4F1EA]/55">Free</span>
            <strong className="text-[#BAC3A9]">₹100</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
