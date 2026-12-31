"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, QrCode, Receipt } from "lucide-react";

const SCENES = [
  {
    id: "monday",
    num: "01",
    time: "Monday · 4:15 pm",
    caption: "The coffee is paid for. Offer a Wednesday pass.",
    line: "“Back on Wednesday? Show this with two cold coffees and the brownie’s on us.”",
    detail: "Sample invitation · Valid next Wed 2–5 pm IST",
  },
  {
    id: "wednesday",
    num: "02",
    time: "Wednesday · 2:40 pm",
    caption: "Two cold coffees on one bill. Check the pass.",
    line: "The guest shows the ticket saved on Monday. No app, login, or phone number.",
    detail: "Buy 2 cold coffees → 1 mini brownie · Before 5 pm IST",
  },
  {
    id: "counter",
    num: "03",
    time: "At the counter",
    caption: "Serve one mini brownie. ₹20 moves from reserved to spent.",
    line: "A single receipt closes the ticket so the same pass can never be redeemed twice.",
    detail: "Redeemed once · Zero double deduction",
  },
] as const;

function SceneVisual({ sceneId }: { sceneId: (typeof SCENES)[number]["id"] }) {
  if (sceneId === "monday") {
    return (
      <div className="rounded-[20px] bg-[var(--surface-raised)] border border-[var(--border)] p-[24px] sm:p-[28px] space-y-[16px]">
        <div className="flex items-center justify-between text-[12px] font-semibold text-[var(--ink-muted)]">
          <span>Counter · After payment</span>
          <span className="tabular-nums text-[var(--clay)]">90s invite</span>
        </div>
        <div className="rounded-[14px] bg-[var(--hero-deep)] text-[var(--hero-cream)] p-[20px] flex items-center justify-between gap-[16px]">
          <div className="space-y-[4px]">
            <p className="text-[12px] text-[var(--gold)] font-semibold tabular-nums">
              Wed 6 Jan · 2–5 pm IST
            </p>
            <p className="font-display text-[24px] leading-tight">Issue return pass</p>
            <p className="text-[13px] text-[var(--hero-muted)]">
              Does not reserve money until saved
            </p>
          </div>
          <div className="h-[64px] w-[64px] rounded-[10px] bg-white flex items-center justify-center shrink-0">
            <QrCode className="h-9 w-9 text-[var(--hero-deep)]" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  if (sceneId === "wednesday") {
    return (
      <div className="rounded-[20px] bg-[var(--hero-mid)] text-[var(--hero-cream)] border border-[var(--hero-rule)] overflow-hidden">
        <div className="p-[24px] space-y-[8px]">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[var(--gold)] font-semibold">Alkapuri Roast House</span>
            <span className="px-[10px] py-[2px] rounded-full bg-[var(--gold-cta)] text-[var(--hero-deep)] font-semibold">
              Valid now
            </span>
          </div>
          <p className="font-display text-[30px] leading-tight">one mini brownie</p>
          <p className="text-[14px] text-[var(--hero-muted)]">
            with two cold coffees on one bill
          </p>
        </div>
        <div className="border-t border-dashed border-[var(--gold)]/40" />
        <div className="p-[20px] flex items-center justify-between gap-[12px] text-[13px] tabular-nums">
          <span className="font-semibold">Wed 6 Jan · 2–5 pm IST</span>
          <span className="px-[10px] py-[4px] rounded-[6px] bg-white text-[var(--hero-deep)] font-mono font-bold tracking-wider">
            SAMPLE
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] bg-[var(--surface-raised)] border border-[var(--ink)] p-[24px] sm:p-[28px] space-y-[16px]">
      <div className="flex items-center justify-between text-[12px] font-semibold text-[var(--accent)]">
        <span className="inline-flex items-center gap-[6px]">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Pass closed · Used once
        </span>
        <Receipt className="h-4 w-4" aria-hidden="true" />
      </div>
      <dl className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-[14px] tabular-nums">
        <div className="py-[10px] flex justify-between">
          <dt className="text-[var(--ink-muted)]">Reserved before</dt>
          <dd className="font-semibold text-[var(--ink)]">₹300</dd>
        </div>
        <div className="py-[10px] flex justify-between">
          <dt className="text-[var(--ink-muted)]">This mini brownie</dt>
          <dd className="font-bold text-[var(--accent)]">−₹20 reserved → +₹20 spent</dd>
        </div>
        <div className="py-[10px] flex justify-between">
          <dt className="text-[var(--ink-muted)]">Available balance</dt>
          <dd className="font-semibold text-[var(--ink)]">₹100 unchanged</dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * Single evolving horizontal track where Previous/Next ALWAYS move the visible
 * scene via real CSS transform — never a dead border highlight across 3 static cards.
 * Stacks vertically on small screens or when motion is paused / reduced.
 */
export function ThreeSceneStory() {
  const [activeIndex, setActiveIndex] = useState(0);

  function prev() {
    setActiveIndex((i) => Math.max(0, i - 1));
  }

  function next() {
    setActiveIndex((i) => Math.min(SCENES.length - 1, i + 1));
  }

  return (
    <section
      id="how-it-works"
      className="w-full bg-[var(--surface-soft)] border-b border-[var(--border)] py-[56px] sm:py-[80px] scroll-mt-[12px]"
    >
      <div className="hh-container space-y-[32px]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-[16px]">
          <div className="space-y-[6px]">
            <h2 className="font-display type-section font-normal text-[var(--ink)]">
              One pass, start to finish.
            </h2>
            <p className="text-[15px] text-[var(--ink-muted)]">
              A separate walkthrough — scrolling never changes the live demo above.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[12px]">
            <span
              className="hidden md:inline text-[14px] font-semibold tabular-nums text-[var(--ink)]"
              aria-live="polite"
            >
              0{activeIndex + 1} / 03
            </span>
            <div className="hidden md:flex items-center gap-[8px]">
              <button
                type="button"
                aria-label="Previous scene"
                onClick={prev}
                disabled={activeIndex === 0}
                className="inline-flex items-center justify-center h-[44px] w-[44px] rounded-full border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-35 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next scene"
                onClick={next}
                disabled={activeIndex === SCENES.length - 1}
                className="inline-flex items-center justify-center h-[44px] w-[44px] rounded-full border border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-35 transition-colors"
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

        {/* Desktop (md+): true sliding horizontal viewport showing ONE active scene at a time */}
        <div className="hidden md:block overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg)]">
          <div
            data-story-track
            data-scene-index={activeIndex}
            className="flex transition-transform duration-500 ease-[var(--ease-v2)]"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {SCENES.map((scene) => (
              <article
                key={scene.id}
                className="w-full shrink-0 p-[36px] lg:p-[48px] grid grid-cols-12 gap-[32px] items-center"
              >
                <div className="col-span-6 space-y-[16px]">
                  <p className="text-[13px] font-semibold tracking-[0.04em] text-[var(--clay)] tabular-nums">
                    {scene.num} · {scene.time}
                  </p>
                  <h3 className="font-display text-[36px] lg:text-[44px] font-normal text-[var(--ink)] leading-[1.06]">
                    {scene.caption}
                  </h3>
                  <p className="text-[16px] lg:text-[17px] text-[var(--ink-muted)] leading-relaxed max-w-[44ch]">
                    {scene.line}
                  </p>
                  <p className="text-[13px] font-medium text-[var(--accent)] pt-[8px]">
                    {scene.detail}
                  </p>
                </div>
                <div className="col-span-6">
                  <SceneVisual sceneId={scene.id} />
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Step dots (desktop) */}
        <div className="hidden md:flex items-center justify-center gap-[8px]" role="tablist" aria-label="Story scenes">
          {SCENES.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              onClick={() => setActiveIndex(idx)}
              className={`min-h-[36px] px-[16px] rounded-full text-[13px] font-medium transition-colors ${
                activeIndex === idx
                  ? "bg-[var(--ink)] text-[var(--hero-cream)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--surface)]"
              }`}
            >
              {scene.time}
            </button>
          ))}
        </div>

        {/* Mobile (<md): clean vertical stack in reading order */}
        <div className="md:hidden space-y-[20px]">
          {SCENES.map((scene) => (
            <article
              key={scene.id}
              className="rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-[20px] space-y-[16px]"
            >
              <div className="space-y-[6px]">
                <p className="text-[12px] font-semibold text-[var(--clay)] tabular-nums">
                  {scene.num} · {scene.time}
                </p>
                <h3 className="font-display text-[28px] font-normal text-[var(--ink)] leading-[1.1]">
                  {scene.caption}
                </h3>
                <p className="text-[15px] text-[var(--ink-muted)] leading-relaxed">
                  {scene.line}
                </p>
              </div>
              <SceneVisual sceneId={scene.id} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
