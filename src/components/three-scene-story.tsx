"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Receipt } from "lucide-react";

const STORY_SCENES = [
  {
    id: "monday",
    num: "01",
    time: "Monday, 4:15 pm",
    caption: "A paid receipt curls out. A hand slips the pass beside it.",
    image: "/images/story-scene-1.webp",
    imageAlt:
      "Empty espresso cup, faint coffee ring, and blank curled receipt strip on the worn oak café table in late-afternoon sunlight",
  },
  {
    id: "wednesday",
    num: "02",
    time: "Wednesday, 2:40 pm",
    caption: "Two cold coffees enter. The saved pass opens on a phone.",
    image: "/images/story-scene-2.webp",
    imageAlt:
      "Two fluted clear glasses of iced cold coffee on dark stoneware saucers in diagonal afternoon light",
  },
  {
    id: "counter",
    num: "03",
    time: "At the counter",
    caption: "Staff confirm the order. A brownie lands. The pass is stamped Used.",
    image: "/images/story-scene-3.webp",
    imageAlt:
      "Close sunlit view of two cold coffees on the oak table beside the counter",
  },
  {
    id: "owner",
    num: "04",
    time: "Owner’s view",
    caption: "The receipt straightens into the ledger. ₹20 moves from reserved to spent.",
    image: "/images/story-scene-4-oak.webp",
    imageAlt: "Quiet sunlit oak table grain beneath the owner receipt summary",
  },
] as const;

type SceneId = (typeof STORY_SCENES)[number]["id"];

function ScenePassArtifact({ sceneId }: { sceneId: SceneId }) {
  if (sceneId === "monday") {
    return (
      <div className="hh-paper-card w-full max-w-[320px] rounded-[18px] border border-[#C9B99F] p-[20px] text-[var(--ink)] shadow-[0_24px_48px_-14px_rgba(27,20,16,0.52)] -rotate-[2.5deg]">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
          <span>Invited · Mon 4:15 pm</span>
          <span className="text-[var(--ink-muted)]">Sample</span>
        </div>
        <p className="font-display text-[24px] leading-[1.1] mt-[10px]">
          Two cold coffees.
          <br />
          One mini brownie on us.
        </p>
        <div className="border-t border-dashed border-[#BFA98B] my-[12px]" />
        <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
          Valid Wed 6 Jan · 2–5 pm IST
        </p>
      </div>
    );
  }

  if (sceneId === "wednesday") {
    return (
      <div className="w-full max-w-[270px] rounded-[28px] bg-[#1B1410] p-[8px] shadow-[0_28px_56px_-18px_rgba(27,20,16,0.68)] rotate-[1.8deg]">
        <div className="hh-paper-card rounded-[22px] p-[18px] text-[var(--ink)] space-y-[12px]">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--accent)]">Alkapuri Roast House</span>
            <span className="px-[8px] py-[2px] rounded-full bg-[var(--jade-soft)] text-[var(--jade)] font-semibold">
              Valid now
            </span>
          </div>
          <div>
            <p className="font-display text-[24px] leading-tight">one mini brownie</p>
            <p className="text-[12px] text-[var(--ink-muted)]">with two cold coffees</p>
          </div>
          <div className="border-t border-dashed border-[#BFA98B]" />
          <div className="rounded-[10px] bg-white border border-[#D8CDBC] p-[10px] text-center">
            <p className="font-mono text-[14px] font-bold tracking-[0.14em] text-[var(--ink)]">
              SAMPLE-ALKA
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (sceneId === "counter") {
    return (
      <div className="relative hh-paper-card w-full max-w-[320px] rounded-[18px] border border-[#C9B99F] p-[22px] text-[var(--ink)] shadow-[0_24px_48px_-14px_rgba(27,20,16,0.52)] -rotate-[1.2deg]">
        <span
          aria-hidden="true"
          className="absolute top-[14px] right-[14px] px-[12px] py-[3px] border-2 border-[var(--accent)] text-[var(--accent)] text-[12px] font-bold uppercase tracking-[0.14em] rounded-[4px] -rotate-[10deg]"
        >
          Used
        </span>
        <div className="inline-flex items-center gap-[6px] text-[12px] font-semibold text-[var(--jade)]">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Order confirmed
        </div>
        <p className="font-display text-[28px] leading-tight mt-[8px]">
          Serve one mini brownie.
        </p>
        <div className="border-t border-dashed border-[#BFA98B] my-[12px]" />
        <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
          Wed 6 Jan · 2:41 pm IST · Alkapuri (sample)
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[350px] rounded-[16px] bg-[#FCF9F2] border border-[#C9B99F] p-[22px] text-[var(--ink)] shadow-[0_24px_52px_-16px_rgba(27,20,16,0.55)]">
      <div className="flex items-center justify-between text-[12px] font-semibold text-[var(--ink-muted)] pb-[12px] border-b border-dashed border-[#BFA98B]">
        <span className="inline-flex items-center gap-[6px] text-[var(--ink)]">
          <Receipt className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          Owner summary
        </span>
        <span className="tabular-nums">Wed 6 Jan</span>
      </div>
      <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums pt-[4px]">
        <div className="py-[10px] flex justify-between">
          <dt className="text-[var(--ink-muted)]">Spent</dt>
          <dd className="font-semibold text-[var(--jade)]">₹800 → ₹820</dd>
        </div>
        <div className="py-[10px] flex justify-between">
          <dt className="text-[var(--ink-muted)]">Reserved</dt>
          <dd className="font-semibold text-[var(--accent)]">₹300 → ₹280</dd>
        </div>
        <div className="py-[10px] flex justify-between">
          <dt className="text-[var(--ink-muted)]">Available</dt>
          <dd className="font-semibold text-[var(--ink)]">₹100 unchanged</dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * Full-bleed four-scene editorial story sharing one worn oak table.
 *
 * - Wide, tall screens (≥1024×680) with normal motion: scoped GSAP ScrollTrigger
 *   pins cleanly for positive horizontal travel across the 4 scenes.
 * - Single source of truth for progress, scene index, Prev/Next, and tabs.
 * - Phones, short screens, reduced motion, or no JS: clean vertical stack in order.
 */
export function ThreeSceneStory() {
  const pinSectionRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktopHorizontal, setIsDesktopHorizontal] = useState(false);

  // Store ScrollTrigger instance ref for programmatic Prev/Next / tab sync
  const scrollToSceneRef = useRef<((index: number) => void) | null>(null);

  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      setIsDesktopHorizontal(
        !reduced && window.innerWidth >= 1024 && window.innerHeight >= 680
      );
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (!isDesktopHorizontal || !pinSectionRef.current || !trackRef.current) {
      scrollToSceneRef.current = null;
      return;
    }

    let ctx: { revert: () => void } | null = null;
    let cancelled = false;

    const setup = async () => {
      try {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled || !pinSectionRef.current || !trackRef.current) return;

        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          const track = trackRef.current!;
          const totalTravel = Math.max(0, track.scrollWidth - track.parentElement!.clientWidth);
          if (totalTravel <= 10) return;

          const tween = gsap.to(track, {
            x: -totalTravel,
            ease: "none",
            scrollTrigger: {
              trigger: pinSectionRef.current!,
              start: "top top",
              end: () => `+=${totalTravel}`,
              pin: true,
              scrub: 0.15,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const idx = Math.round(self.progress * (STORY_SCENES.length - 1));
                setActiveIndex(Math.max(0, Math.min(STORY_SCENES.length - 1, idx)));
              },
            },
          });

          const st = tween.scrollTrigger;
          scrollToSceneRef.current = (index: number) => {
            const clamped = Math.max(0, Math.min(STORY_SCENES.length - 1, index));
            setActiveIndex(clamped);
            if (!st) return;
            const targetProgress = clamped / (STORY_SCENES.length - 1);
            const targetY = st.start + (st.end - st.start) * targetProgress;
            window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
          };
        }, pinSectionRef);
      } catch {
        // Leave usable button-driven track if GSAP fails to load
      }
    };

    void setup();

    return () => {
      cancelled = true;
      scrollToSceneRef.current = null;
      ctx?.revert();
    };
  }, [isDesktopHorizontal]);

  const goToScene = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(STORY_SCENES.length - 1, idx));
    setActiveIndex(clamped);
    if (scrollToSceneRef.current) {
      scrollToSceneRef.current(clamped);
    }
  }, []);

  return (
    <section
      id="how-it-works"
      aria-label="How one Wednesday pass works"
      className="w-full bg-[#1B1410] text-[var(--hero-cream)] scroll-anchor"
    >
      {/* Desktop pinned full-bleed horizontal chapter (≥1024×680 normal motion) */}
      <div
        ref={pinSectionRef}
        className="hidden lg:flex flex-col justify-between h-[100svh] max-h-[920px] min-h-[680px] overflow-hidden relative"
      >
        {/* Top bar overlaid cleanly */}
        <div className="hh-container relative z-20 pt-[88px] pb-[16px] flex items-center justify-between gap-[16px]">
          <div className="space-y-[2px]">
            <h2 className="font-display text-[36px] xl:text-[44px] font-normal leading-none text-[#F6F1E7]">
              One pass, start to finish.
            </h2>
          </div>

          <div className="flex items-center gap-[12px]">
            <span
              className="text-[14px] font-semibold tabular-nums text-[var(--brass)]"
              aria-live="polite"
            >
              0{activeIndex + 1} / 0{STORY_SCENES.length}
            </span>
            <button
              type="button"
              aria-label="Previous scene"
              onClick={() => goToScene(activeIndex - 1)}
              disabled={activeIndex === 0}
              className="hh-press inline-flex items-center justify-center h-[42px] w-[42px] rounded-full border border-[#F6F1E7]/30 text-[#F6F1E7] hover:bg-white/10 disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next scene"
              onClick={() => goToScene(activeIndex + 1)}
              disabled={activeIndex === STORY_SCENES.length - 1}
              className="hh-press inline-flex items-center justify-center h-[42px] w-[42px] rounded-full border border-[#F6F1E7]/30 text-[#F6F1E7] hover:bg-white/10 disabled:opacity-35"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href="#pricing"
              className="hh-link-underline text-[13px] font-medium text-[#F6F1E7]/85 hover:text-[#F6F1E7] ml-[6px]"
            >
              Skip to pricing
            </a>
          </div>
        </div>

        {/* Full-bleed horizontal track */}
        <div className="flex-1 w-full overflow-hidden relative">
          <div
            ref={trackRef}
            data-story-track
            data-scene-index={activeIndex}
            className="flex h-full w-full"
          >
            {STORY_SCENES.map((scene) => (
              <article
                key={scene.id}
                className="relative w-full h-full shrink-0 flex items-center"
              >
                {/* Shared oak table background photograph */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scene.image}
                  alt={scene.imageAlt}
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(27,20,16,0.78) 0%, rgba(27,20,16,0.45) 45%, rgba(27,20,16,0.68) 100%)",
                  }}
                />

                <div className="hh-container relative z-10 grid grid-cols-12 gap-[32px] items-center">
                  <div className="col-span-6 space-y-[14px]">
                    <p className="text-[13px] font-semibold tracking-[0.04em] text-[var(--brass)] tabular-nums">
                      {scene.num} · {scene.time}
                    </p>
                    <h3 className="font-display text-[42px] xl:text-[54px] font-normal leading-[1.06] text-[#F6F1E7] drop-shadow-[0_2px_18px_rgba(27,20,16,0.5)]">
                      {scene.caption}
                    </h3>
                  </div>

                  <div className="col-span-6 flex justify-end">
                    <ScenePassArtifact sceneId={scene.id} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom scene selector dots */}
        <div
          className="hh-container relative z-20 py-[20px] flex items-center justify-center gap-[8px]"
          role="tablist"
          aria-label="Story scenes"
        >
          {STORY_SCENES.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              onClick={() => goToScene(idx)}
              className={`hh-press min-h-[36px] px-[16px] rounded-full text-[13px] font-medium transition-colors ${
                activeIndex === idx
                  ? "bg-[#F6F1E7] text-[#211B17]"
                  : "text-[#F6F1E7]/75 hover:text-[#F6F1E7] hover:bg-white/10"
              }`}
            >
              {scene.time}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile, tablet, short-window & reduced-motion vertical editorial sequence */}
      <div className="lg:hidden py-[56px] sm:py-[72px] space-y-[32px]">
        <div className="hh-container flex items-end justify-between gap-[16px]">
          <h2 className="font-display type-section font-normal text-[#F6F1E7]">
            One pass, start to finish.
          </h2>
          <a
            href="#pricing"
            className="text-[13px] font-medium text-[var(--brass)] underline underline-offset-4 shrink-0"
          >
            Skip to pricing
          </a>
        </div>

        <div className="space-y-[24px]">
          {STORY_SCENES.map((scene) => (
            <article key={scene.id} className="relative overflow-hidden">
              <div className="relative h-[220px] sm:h-[280px] w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scene.image}
                  alt={scene.imageAlt}
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1B1410] via-[#1B1410]/25 to-transparent"
                />
              </div>

              <div className="hh-container -mt-[40px] relative z-10 pb-[28px] space-y-[20px]">
                <div className="space-y-[6px]">
                  <p className="text-[12px] font-semibold tracking-[0.04em] text-[var(--brass)] tabular-nums">
                    {scene.num} · {scene.time}
                  </p>
                  <h3 className="font-display text-[28px] sm:text-[34px] font-normal leading-[1.08] text-[#F6F1E7]">
                    {scene.caption}
                  </h3>
                </div>
                <div className="flex justify-center sm:justify-start">
                  <ScenePassArtifact sceneId={scene.id} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
