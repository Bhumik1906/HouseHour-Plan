"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Receipt } from "lucide-react";

const STORY_SCENES = [
  {
    id: "first-visit",
    num: "01",
    eyebrow: "The First Purchase",
    time: "Initial visit",
    title: "Staff confirm the initial paid purchase and create an invitation.",
    caption:
      "After payment at the counter, staff tap once to generate a unique, single-use invitation. Nothing is reserved from your reward budget until the guest claims it.",
    image: "/images/story-scene-1.webp",
    imageAlt:
      "Empty espresso cup and blank paper receipt strip on a warm oak café table",
  },
  {
    id: "invitation",
    num: "02",
    eyebrow: "The Invitation",
    time: "90-second claim window",
    title: "The guest claims the invitation within 90 seconds and saves a return pass.",
    caption:
      "The saved pass is valid for your configured future quiet-hour window — not just 90 seconds. Its reward unit cost is reserved atomically against your approved budget.",
    image: "/images/story-scene-2.webp",
    imageAlt:
      "Two glasses of iced cold coffee on dark stoneware saucers in afternoon window light",
  },
  {
    id: "return",
    num: "03",
    eyebrow: "The Return",
    time: "Quiet-hour window",
    title: "The guest returns during the quiet hour and staff validate the order.",
    caption:
      "Staff scan the QR code or enter the backup code, confirm the qualifying paid purchase manually, and mark the pass redeemed. Duplicate scans are blocked.",
    image: "/images/story-scene-3.webp",
    imageAlt: "Close sunlit view of two cold coffees on the oak table beside the counter",
  },
  {
    id: "ledger",
    num: "04",
    eyebrow: "The Ledger",
    time: "Instant accounting",
    title: "The system records the redemption and updates the reward budget.",
    caption:
      "The reserved reward moves into spent once. If a saved pass expires unused after the window closes, its reservation releases back to available automatically.",
    image: "/images/story-scene-4-oak.webp",
    imageAlt: "Quiet sunlit oak grain behind the owner receipt ledger",
  },
] as const;

type SceneId = (typeof STORY_SCENES)[number]["id"];

function StageArtifact({ sceneId }: { sceneId: SceneId }) {
  if (sceneId === "first-visit") {
    return (
      <div className="w-full max-w-[276px] hh-receipt-edge bg-[#FBFAF7] text-[#252722] rounded-t-[8px] px-[22px] pt-[20px] pb-[24px] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)] -rotate-[1.5deg]">
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#5A5D54]">
          Initial bill · Sample
        </p>
        <div className="border-t border-dashed border-[#C2B9AA] my-[10px]" />
        <dl className="space-y-[5px] font-mono text-[12px] tabular-nums">
          <div className="flex justify-between">
            <dt>2× Cold coffee</dt>
            <dd>₹360</dd>
          </div>
          <div className="flex justify-between text-[#5A5D54]">
            <dt>Payment confirmed</dt>
            <dd>PAID</dd>
          </div>
        </dl>
        <div className="border-t border-dashed border-[#C2B9AA] mt-[12px] pt-[10px] text-[11.5px] font-semibold text-[#4F5544]">
          Single-use invite ready (90s)
        </div>
      </div>
    );
  }

  if (sceneId === "invitation") {
    return (
      <div className="w-full max-w-[330px] hh-glass-dark rounded-[20px] p-[24px] text-[#F3F0E9] rotate-[1deg]">
        <div className="flex items-center justify-between text-[11px]">
          <span className="px-[10px] py-[3px] rounded-full bg-[#777D69]/28 border border-[#B8C0A8]/35 font-semibold text-[#D6DCCB] tabular-nums">
            Wed · 2–5 pm IST
          </span>
          <span className="text-[#F3F0E9]/62 uppercase tracking-[0.08em]">Browser-saved</span>
        </div>
        <p className="font-display text-[30px] leading-[1.08] mt-[14px]">
          One mini brownie
          <br />
          <em className="italic text-[#D8AE96]">with two cold coffees.</em>
        </p>
        <div className="border-t border-dashed border-[rgba(243,240,233,0.22)] my-[14px]" />
        <div className="rounded-[10px] bg-[#FBFAF7] text-[#252722] py-[10px] text-center font-mono text-[13.5px] font-bold tracking-[0.16em]">
          SAMPLE-ALKA
        </div>
      </div>
    );
  }

  if (sceneId === "return") {
    return (
      <div className="relative w-full max-w-[330px] bg-[#FBFAF7] text-[#252722] rounded-[18px] p-[24px] shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)] -rotate-[0.8deg]">
        <span
          aria-hidden="true"
          className="absolute top-[16px] right-[16px] px-[10px] py-[3px] border-2 border-[#4F5544] text-[#4F5544] font-mono text-[11px] font-bold uppercase tracking-[0.14em] rounded-[4px] -rotate-[8deg]"
        >
          Used
        </span>
        <div className="inline-flex items-center gap-[6px] text-[12px] font-semibold text-[#4F5544]">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Qualifying order confirmed
        </div>
        <p className="font-display text-[30px] leading-[1.08] mt-[10px]">
          Serve one mini brownie.
        </p>
        <div className="border-t border-dashed border-[#C2B9AA] my-[14px]" />
        <p className="font-mono text-[11.5px] text-[#5A5D54] tabular-nums">
          Redeemed once · Backup code retired
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[356px] hh-glass-dark rounded-[20px] p-[24px] text-[#F3F0E9] space-y-[14px]">
      <div className="flex items-center justify-between pb-[12px] border-b border-[rgba(243,240,233,0.14)] text-[12px]">
        <span className="inline-flex items-center gap-[6px] font-semibold">
          <Receipt className="h-4 w-4 text-[#C7967A]" aria-hidden="true" />
          Owner ledger · Illustrative
        </span>
        <span className="text-[#F3F0E9]/60 tabular-nums">Integer paise</span>
      </div>
      <dl className="divide-y divide-[rgba(243,240,233,0.12)] text-[14px] tabular-nums">
        <div className="py-[10px] flex justify-between">
          <dt className="text-[#F3F0E9]/70">Spent</dt>
          <dd className="font-semibold text-[#F3F0E9]">₹800 → ₹820</dd>
        </div>
        <div className="py-[10px] flex justify-between">
          <dt className="text-[#F3F0E9]/70">Reserved</dt>
          <dd className="font-semibold text-[#D8AE96]">₹300 → ₹280</dd>
        </div>
        <div className="py-[10px] flex justify-between">
          <dt className="text-[#F3F0E9]/70">Available</dt>
          <dd className="font-semibold text-[#B8C0A8]">₹100 unchanged</dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * Four-stage How HouseHour Works section.
 * Zero giant pin-spacer scroll voids!
 * Single semantic DOM list: interactive 4-step editorial stage on desktop,
 * natural crisp sequential list on mobile.
 */
export function ThreeSceneStory() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = STORY_SCENES[activeIndex] ?? STORY_SCENES[0];

  return (
    <section
      id="how-it-works"
      aria-label="How HouseHour works"
      className="on-dark w-full bg-[#252722] text-[#F3F0E9] py-[72px] sm:py-[104px] scroll-anchor"
    >
      <div className="hh-container space-y-[44px]">
        {/* Header row */}
        <div className="flex flex-wrap items-end justify-between gap-[16px]">
          <div className="space-y-[8px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C7967A]">
              How HouseHour works
            </p>
            <h2 className="font-display text-[36px] sm:text-[48px] xl:text-[56px] font-normal leading-[1.02] text-[#F3F0E9]">
              Four steps, from bill to ledger.
            </h2>
          </div>
          <div className="hidden lg:flex items-center gap-[10px]">
            <span
              className="font-mono text-[12.5px] font-semibold tabular-nums text-[#C7967A] mr-[4px]"
              aria-live="polite"
            >
              0{activeIndex + 1} / 0{STORY_SCENES.length}
            </span>
            <button
              type="button"
              aria-label="Previous step"
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              disabled={activeIndex === 0}
              className="hh-press inline-flex items-center justify-center h-[38px] w-[38px] rounded-full border border-[rgba(243,240,233,0.26)] text-[#F3F0E9] hover:border-[#F3F0E9] disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next step"
              onClick={() => setActiveIndex((i) => Math.min(STORY_SCENES.length - 1, i + 1))}
              disabled={activeIndex === STORY_SCENES.length - 1}
              className="hh-press inline-flex items-center justify-center h-[38px] w-[38px] rounded-full border border-[rgba(243,240,233,0.26)] text-[#F3F0E9] hover:border-[#F3F0E9] disabled:opacity-30"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Single semantic 4-step list — clickable rail on desktop, clean sequential cards on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[28px] lg:gap-[36px] items-stretch">
          <div className="lg:col-span-5 divide-y divide-[rgba(243,240,233,0.12)] border-t border-b border-[rgba(243,240,233,0.12)]">
            {STORY_SCENES.map((scene, idx) => {
              const selected = idx === activeIndex;
              return (
                <article
                  key={scene.id}
                  onClick={() => setActiveIndex(idx)}
                  className={`py-[20px] lg:py-[22px] lg:px-[18px] lg:cursor-pointer transition-colors ${
                    selected
                      ? "lg:bg-[rgba(243,240,233,0.06)]"
                      : "lg:hover:bg-[rgba(243,240,233,0.03)]"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveIndex(idx)}
                    className="w-full text-left flex gap-[14px] items-start"
                  >
                    <span
                      className={`font-mono text-[12px] font-semibold tabular-nums pt-[3px] shrink-0 ${
                        selected ? "text-[#C7967A]" : "text-[#F3F0E9]/45"
                      }`}
                    >
                      {scene.num}
                    </span>
                    <div className="space-y-[4px] min-w-0">
                      <p
                        className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${
                          selected ? "text-[#C7967A]" : "text-[#F3F0E9]/50"
                        }`}
                      >
                        {scene.eyebrow} · {scene.time}
                      </p>
                      <h3
                        className={`font-display text-[22px] sm:text-[24px] leading-[1.16] ${
                          selected ? "text-[#F3F0E9]" : "lg:text-[#F3F0E9]/78 text-[#F3F0E9]"
                        }`}
                      >
                        {scene.title}
                      </h3>
                      <p
                        className={`text-[13.5px] leading-relaxed pt-[2px] ${
                          selected ? "text-[#F3F0E9]/76" : "lg:hidden text-[#F3F0E9]/72"
                        }`}
                      >
                        {scene.caption}
                      </p>
                    </div>
                  </button>
                  {/* Inline artifact on mobile only */}
                  <div className="lg:hidden mt-[18px] flex justify-center">
                    <StageArtifact sceneId={scene.id} />
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop active visual stage */}
          <div className="hidden lg:flex lg:col-span-7 relative rounded-[24px] overflow-hidden border border-[rgba(243,240,233,0.16)] min-h-[430px] items-center justify-center p-[40px] hh-card-hover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={active.image}
              src={active.image}
              alt={active.imageAlt}
              width={1280}
              height={720}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-42 saturate-[0.7] hh-tab-enter"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(155deg, rgba(37,39,34,0.82) 0%, rgba(37,39,34,0.56) 55%, rgba(37,39,34,0.84) 100%)",
              }}
            />
            <div key={active.id} className="relative z-10 w-full flex flex-col items-center gap-[20px] hh-tab-enter">
              <StageArtifact sceneId={active.id} />
              <p className="text-[12.5px] text-[#F3F0E9]/82 text-center max-w-md bg-[#252722]/75 px-[14px] py-[6px] rounded-full border border-[rgba(243,240,233,0.12)] tabular-nums">
                {active.num} — {active.eyebrow} · {active.time}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
