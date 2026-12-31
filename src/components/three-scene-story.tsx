"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const STORY_SCENES = [
  {
    num: "01",
    heading: "Pick a quiet hour.",
    body: "Choose one recurring slow afternoon — such as Wednesday 2 pm to 5 pm IST — and set a hard reward cap you are comfortable funding.",
    detail: "Example: ₹1,200 cap · ₹20 per reward · Wed 2–5 pm IST",
  },
  {
    num: "02",
    heading: "Offer a pass.",
    body: "After a guest pays at the counter, staff tap Issue pass and show a short-lived code. Guests save it in their browser without an app or phone number.",
    detail: "Sample pass: Buy 2 cold coffees → 1 mini brownie next Wednesday",
  },
  {
    num: "03",
    heading: "Welcome them back.",
    body: "When the guest returns in the agreed window, staff scan the pass once and confirm the paid order. The budget updates cleanly with zero double deductions.",
    detail: "One-time redemption · Clear weekly comparison",
  },
] as const;

const MARQUEE_ITEMS = [
  "No guest app",
  "Owner-set reward cap",
  "One-time passes",
  "No phone numbers collected",
  "Plain weekly comparison",
  "Staff counter in seconds",
] as const;

export function ThreeSceneStory() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const mq = window.matchMedia(
      "(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)"
    );
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    async function setupPin() {
      cleanup?.();
      cleanup = undefined;

      const isPaused = document.documentElement.getAttribute("data-motion") === "paused";
      if (!mq.matches || isPaused) {
        setPinned(false);
        return;
      }

      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled || !sectionRef.current || !trackRef.current) return;

        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          const getDistance = () =>
            Math.max(0, (trackRef.current?.scrollWidth ?? 0) - (sectionRef.current?.clientWidth ?? 0));

          if (getDistance() <= 0) return;

          setPinned(true);
          gsap.to(trackRef.current, {
            x: () => -getDistance(),
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              pin: true,
              scrub: true,
              invalidateOnRefresh: true,
              end: () => `+=${Math.max(900, getDistance() * 1.15)}`,
              onUpdate: (self) => {
                const idx = Math.min(2, Math.floor(self.progress * 3));
                setActiveIndex(idx);
              },
            },
          });
        }, sectionRef);

        cleanup = () => {
          ctx.revert();
          setPinned(false);
        };
      } catch {
        setPinned(false);
      }
    }

    void setupPin();

    const onMqChange = () => void setupPin();
    mq.addEventListener("change", onMqChange);

    const observer = new MutationObserver(() => {
      void setupPin();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-motion"],
    });

    return () => {
      cancelled = true;
      mq.removeEventListener("change", onMqChange);
      observer.disconnect();
      cleanup?.();
    };
  }, []);

  function goToScene(idx: number) {
    const clamped = Math.max(0, Math.min(STORY_SCENES.length - 1, idx));
    setActiveIndex(clamped);
    if (!pinned && trackRef.current) {
      const card = trackRef.current.children[clamped] as HTMLElement | undefined;
      card?.scrollIntoView?.({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
  }

  return (
    <>
      <section
        id="how-it-works"
        ref={sectionRef}
        className="w-full bg-[var(--surface-soft)] border-b border-[var(--border)] overflow-hidden scroll-mt-[24px]"
      >
        <div className="hh-container pt-[56px] sm:pt-[80px] pb-[24px] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-[16px]">
          <div className="space-y-[8px]">
            <p className="text-[13px] font-semibold tracking-[0.06em] uppercase text-[var(--clay)]">
              How it works
            </p>
            <h2 className="font-display type-section font-normal text-[var(--ink)]">
              Give them a reason to return.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-[12px]">
            <span className="text-[14px] font-semibold tabular-nums text-[var(--ink)]">
              0{activeIndex + 1} / 03
            </span>
            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                aria-label="Previous scene"
                onClick={() => goToScene(activeIndex - 1)}
                disabled={activeIndex === 0}
                className="inline-flex items-center justify-center h-[44px] w-[44px] rounded-full border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next scene"
                onClick={() => goToScene(activeIndex + 1)}
                disabled={activeIndex === STORY_SCENES.length - 1}
                className="inline-flex items-center justify-center h-[44px] w-[44px] rounded-full border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-40"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <a
              href="#pricing"
              className="text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] underline underline-offset-4 min-h-[44px] inline-flex items-center"
            >
              Skip to pricing
            </a>
          </div>
        </div>

        {/* Horizontal track on pinned desktop; clean vertical stack on mobile/tablet/reduced motion */}
        <div
          ref={trackRef}
          className={`pb-[64px] sm:pb-[88px] ${
            pinned
              ? "flex flex-nowrap gap-[24px] w-max pl-[max(6.25vw,24px)] pr-[max(6.25vw,24px)]"
              : "hh-container grid grid-cols-1 lg:grid-cols-3 gap-[24px]"
          }`}
        >
          {STORY_SCENES.map((scene, idx) => (
            <article
              key={scene.num}
              className={`${
                pinned ? "w-[min(82vw,680px)] shrink-0" : "w-full"
              } p-[28px] sm:p-[40px] rounded-[24px] border bg-[var(--surface-raised)] flex flex-col justify-between gap-[32px] transition-colors ${
                activeIndex === idx ? "border-[var(--ink)]" : "border-[var(--border)]"
              }`}
            >
              <div className="space-y-[16px]">
                <span className="font-display text-[48px] sm:text-[56px] leading-none tabular-nums text-[var(--clay)]">
                  {scene.num}
                </span>
                <h3 className="font-display text-[32px] sm:text-[42px] font-normal text-[var(--ink)] leading-[1.08]">
                  {scene.heading}
                </h3>
                <p className="text-[16px] sm:text-[18px] text-[var(--ink-muted)] leading-relaxed max-w-[52ch]">
                  {scene.body}
                </p>
              </div>

              <div className="pt-[20px] border-t border-dashed border-[var(--border-strong)] flex items-center justify-between gap-[12px]">
                <span className="text-[13px] font-semibold text-[var(--accent)] tabular-nums">
                  {scene.detail}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Narrow quiet factual marquee strip */}
      <div
        className="hh-marquee-wrap w-full overflow-hidden bg-[var(--hero-deep)] text-[var(--gold)] border-b border-[var(--hero-rule)] py-[16px]"
        aria-label="Key product facts"
      >
        <div className="hh-marquee-track flex w-max gap-[48px] whitespace-nowrap text-[14px] font-medium tracking-[0.02em]">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-[48px]">
              <span>{item}</span>
              <span aria-hidden="true" className="w-[4px] h-[4px] rounded-full bg-[var(--gold)]/60" />
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
