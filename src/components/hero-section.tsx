"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Rotate3d } from "lucide-react";
import { OpeningIntro } from "@/components/opening-intro";
import { MagneticWrap } from "@/components/motion-primitives";

/**
 * HOUSEHOUR V5 — Warm Editorial Hero
 * Precision interface composition on warm porcelain ground (#F3F0E9).
 * Shows hospitality and software together: a physical paid receipt handing off
 * to a frosted return pass and compact live budget ledger chip.
 */
export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [ptr, setPtr] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) return;

    const onScroll = () => {
      if (window.innerWidth < 1024) return;
      setScrollY(Math.min(480, window.scrollY));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || window.innerWidth < 1024 || !heroRef.current) return;
      const r = heroRef.current.getBoundingClientRect();
      const nx = (e.clientX / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      setPtr({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
    };

    const el = heroRef.current;
    window.addEventListener("scroll", onScroll, { passive: true });
    el?.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      el?.removeEventListener("pointermove", onMove);
    };
  }, []);

  function handleSeePass() {
    window.dispatchEvent(new CustomEvent("hh:demo-view", { detail: { role: "guest" } }));
  }

  return (
    <section
      ref={heroRef}
      aria-label="HouseHour — Quiet-hour return passes for independent cafés"
      className="relative w-full overflow-hidden bg-[#F3F0E9] text-[#252722] border-b border-[var(--border)]"
    >
      <OpeningIntro />

      {/* Subtle warm editorial background texture + architectural column tint */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-y-0 right-0 w-full lg:w-[46%] bg-[#EDE9E0]/65 border-l border-[#E5E0D7]/80"
          style={{
            transform: `translate3d(0, ${(scrollY * 0.04).toFixed(1)}px, 0)`,
          }}
        />
      </div>

      <div className="hh-container relative z-10 py-[32px] sm:py-[56px] lg:py-[80px] flex flex-col justify-between gap-[36px] lg:gap-[52px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[40px] lg:gap-[32px] items-center">
          {/* LEFT (7 cols): Editorial headline, clear proposition, restrained CTAs */}
          <div className="lg:col-span-7 space-y-[22px] sm:space-y-[26px]">
            <p className="inline-flex items-center gap-[8px] text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[var(--olive-deep)]">
              <span className="h-[6px] w-[6px] rounded-full bg-[var(--clay)]" aria-hidden="true" />
              Quiet-hour return passes · Independent cafés
            </p>

            <h1 className="font-display type-hero text-[#252722]">
              See you
              <br />
              <em className="italic text-[#85543C]">Wednesday.</em>
            </h1>

            <p className="text-[16px] sm:text-[18.5px] leading-[1.58] text-[#5A5D54] max-w-[46ch]">
              Give today’s guests a reason to come back when your café is quiet. You choose the
              reward, set the spending limit and stay in control.
            </p>

            <div className="flex flex-wrap items-center gap-[12px] pt-[6px]">
              <MagneticWrap>
                <Link
                  href="/pilot?plan=automate"
                  className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[50px] px-[26px] rounded-full bg-[var(--espresso)] text-[#FBFAF7] text-[14.5px] font-semibold hover:bg-[#252722]"
                >
                  Request a pilot
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </MagneticWrap>
              <Link
                href="/#product"
                className="hh-press inline-flex items-center justify-center gap-[8px] min-h-[50px] px-[24px] rounded-full border border-[#C2B9AA] bg-[#FBFAF7] text-[#252722] text-[14.5px] font-medium hover:border-[#382F28]"
              >
                Explore the demo
              </Link>
            </div>

            <div className="pt-[4px] flex flex-wrap gap-x-[18px] gap-y-[6px] text-[12.5px] text-[#5A5D54]">
              <span>No app or phone number for guests</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C2B9AA]">·</span>
              <span>No automatic POS dependency</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C2B9AA]">·</span>
              <span>No payment on enquiry</span>
            </div>
          </div>

          {/* RIGHT (5 cols): Layered receipt → frosted return pass → compact budget chip */}
          <div className="lg:col-span-5 relative flex flex-col items-center lg:items-end justify-center lg:min-h-[440px]">
            {/* Layer 1 (Back-left): Serrated physical café receipt */}
            <div
              className="hidden sm:block absolute left-2 lg:-left-[34px] top-[8px] w-[198px] hh-receipt-edge bg-[#FBFAF7] text-[#252722] rounded-t-[6px] border border-[#E5E0D7] px-[16px] pt-[15px] pb-[18px] shadow-[0_18px_36px_-22px_rgba(37,39,34,0.28)] pointer-events-none select-none"
              style={{
                transform: `translate3d(${(ptr.x * -5).toFixed(1)}px, ${(scrollY * -0.04 + ptr.y * -4).toFixed(1)}px, 0) rotate(-5.5deg)`,
                transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              aria-hidden="true"
            >
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5A5D54]">
                Paid bill · Sample
              </p>
              <div className="border-t border-dashed border-[#C2B9AA] my-[8px]" />
              <div className="space-y-[4px] font-mono text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <span>2× Cold coffee</span>
                  <span>₹360</span>
                </div>
                <div className="flex justify-between text-[#5A5D54]">
                  <span>Mon · 4:15 pm</span>
                  <span>PAID</span>
                </div>
              </div>
              <div className="border-t border-dashed border-[#C2B9AA] mt-[8px] pt-[7px] flex items-center justify-between text-[10px] font-semibold text-[#4F5544]">
                <span>90s invite issued</span>
                <span>→</span>
              </div>
            </div>

            {/* Layer 2 (Center focus): Frosted return pass card */}
            <article
              data-testid="hero-pass-card"
              className="relative z-10 w-full max-w-[384px] hh-glass-light rounded-[20px] p-[22px] sm:p-[26px] text-[#252722]"
              style={{
                transform: `translate3d(${(ptr.x * 4).toFixed(1)}px, ${(scrollY * -0.08 + ptr.y * 4).toFixed(1)}px, 0) rotate(${flipped ? "0deg" : "0.8deg"})`,
                transition: "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {!flipped ? (
                <div className="space-y-[16px]">
                  <div className="flex items-center justify-between gap-[10px]">
                    <span className="inline-flex items-center gap-[6px] px-[10px] py-[4px] rounded-full bg-[#E6E8E0] text-[11px] font-semibold tracking-[0.03em] text-[#4F5544] tabular-nums">
                      Wed · 2–5 pm IST
                    </span>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#73756C]">
                      Illustrative pass
                    </span>
                  </div>

                  <div>
                    <p className="text-[12px] font-medium text-[#5A5D54]">
                      Alkapuri Roast House · Sample café
                    </p>
                    <h2 className="font-display text-[32px] sm:text-[36px] leading-[1.04] text-[#252722] mt-[4px]">
                      One mini brownie
                      <br />
                      <em className="italic text-[#85543C]">with two cold coffees.</em>
                    </h2>
                  </div>

                  <div className="border-t border-dashed border-[#C2B9AA]" />

                  <div className="flex items-center justify-between gap-[10px]">
                    <Link
                      href="/?view=guest#product"
                      onClick={handleSeePass}
                      className="hh-press inline-flex items-center gap-[6px] min-h-[38px] px-[16px] rounded-full bg-[#252722] text-[#FBFAF7] text-[13px] font-semibold hover:bg-[#382F28] whitespace-nowrap"
                    >
                      See guest pass
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setFlipped(true)}
                      className="inline-flex items-center gap-[5px] min-h-[38px] px-[10px] rounded-full text-[13px] font-medium text-[#5A5D54] hover:text-[#252722] whitespace-nowrap"
                    >
                      <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                      Terms
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-[14px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#85543C]">
                      Pass conditions · Sample
                    </span>
                    <span className="text-[11px] text-[#5A5D54] tabular-nums">Wed · 2–5 pm</span>
                  </div>
                  <ul className="space-y-[8px] text-[13.5px] leading-snug text-[#252722]">
                    <li className="flex gap-[8px]">
                      <CheckCircle2 className="h-4 w-4 text-[#4F5544] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Two paid cold coffees on one bill between 2:00 pm and 5:00 pm IST.</span>
                    </li>
                    <li className="flex gap-[8px]">
                      <CheckCircle2 className="h-4 w-4 text-[#4F5544] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Single-use browser pass. No app install or phone number required.</span>
                    </li>
                    <li className="flex gap-[8px]">
                      <CheckCircle2 className="h-4 w-4 text-[#4F5544] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Unused passes expire at 5:00 pm IST and release ₹20 back to budget.</span>
                    </li>
                  </ul>
                  <div className="pt-[10px] border-t border-dashed border-[#C2B9AA] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setFlipped(false)}
                      className="hh-press min-h-[38px] px-[14px] rounded-full bg-[#252722] text-[#FBFAF7] text-[13px] font-semibold hover:bg-[#382F28]"
                    >
                      Back to pass
                    </button>
                    <Link
                      href="/?view=guest#product"
                      onClick={handleSeePass}
                      className="text-[13px] font-semibold text-[#85543C] hover:underline underline-offset-4"
                    >
                      Open guest view →
                    </Link>
                  </div>
                </div>
              )}
            </article>

            {/* Layer 3 (Front-right): Compact live budget ledger chip */}
            <div
              className="mt-[14px] lg:mt-0 lg:relative lg:-mt-[16px] lg:-mr-[6px] z-20 w-full max-w-[312px] rounded-[16px] bg-[#252722] text-[#F3F0E9] px-[18px] py-[14px] space-y-[10px] shadow-[0_20px_40px_-20px_rgba(37,39,34,0.42)]"
              style={{
                transform: `translate3d(${(ptr.x * 7).toFixed(1)}px, ${(scrollY * -0.12 + ptr.y * 6).toFixed(1)}px, 0)`,
                transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-[#F3F0E9]/68 uppercase tracking-[0.08em]">
                  Reward budget · Sample
                </span>
                <span className="text-[#F3F0E9] tabular-nums">₹1,200 cap</span>
              </div>
              <div className="w-full h-[6px] rounded-full bg-[#F3F0E9]/14 overflow-hidden flex">
                <div className="h-full bg-[#F3F0E9]" style={{ width: "66.6%" }} />
                <div className="h-full bg-[#AA765B]" style={{ width: "25%" }} />
                <div className="h-full bg-[#777D69]" style={{ width: "8.4%" }} />
              </div>
              <div className="grid grid-cols-3 gap-[8px] text-[11px] tabular-nums">
                <div>
                  <span className="block text-[#F3F0E9]/55">Spent</span>
                  <strong className="text-[#F3F0E9]">₹800</strong>
                </div>
                <div>
                  <span className="block text-[#F3F0E9]/55">Reserved</span>
                  <strong className="text-[#D8AE96]">₹300</strong>
                </div>
                <div className="text-right">
                  <span className="block text-[#F3F0E9]/55">Available</span>
                  <strong className="text-[#B8C0A8]">₹100</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal bottom editorial rail */}
        <div className="pt-[18px] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-[12px] text-[11px] font-medium uppercase tracking-[0.14em] text-[#73756C]">
          <span>Vadodara · Built for independent cafés · Asia/Kolkata (IST)</span>
          <span className="tabular-nums">Approved = Spent + Reserved + Available</span>
        </div>
      </div>
    </section>
  );
}
