"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

export const INTRO_STORAGE_KEY = "hh_intro_seen_v5";
export const INTRO_REPLAY_EVENT = "hh:replay-intro";
const HARD_CAP_MS = 1150;
const INTRO_PHASE_MS = {
  progress: 80,
  exit: 760,
  done: 1060,
} as const;

export type IntroPhase = "hidden" | "show" | "exit";

function shouldSkipAutomaticIntro(): boolean {
  if (typeof window === "undefined") return true;
  if (window.location.pathname !== "/") return true;
  if (window.location.hash && window.location.hash.length > 1) return true;
  if (window.location.search && window.location.search.includes("view=")) return true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  try {
    if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1") return true;
  } catch {
    // storage blocked — fail open once
  }
  return false;
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

/**
 * HouseHour V5 Branded Loading Screen.
 * Minimal typographic wordmark + hairline receipt-inspired progress reveal.
 * Runs once per session on `/` (~0.9s), never blocks interaction, skips on reduced motion.
 */
export function OpeningIntro() {
  const [phase, setPhase] = useState<IntroPhase>("hidden");
  const timersRef = useRef<number[]>([]);
  const runningRef = useRef(false);
  const hasAutoRunRef = useRef(false);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const finish = useCallback(
    (skipped = false) => {
      clearTimers();
      runningRef.current = false;
      markIntroSeen();
      setPhase("hidden");
      if (skipped) {
        document.documentElement.removeAttribute("data-hh-intro");
      } else {
        document.documentElement.setAttribute("data-hh-intro", "done");
      }
    },
    [clearTimers]
  );

  const startSequence = useCallback(
    (isReplay = false) => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        finish(true);
        return;
      }
      clearTimers();
      runningRef.current = true;
      markIntroSeen();
      document.documentElement.setAttribute("data-hh-intro", isReplay ? "replay" : "playing");
      setPhase("show");

      timersRef.current.push(
        window.setTimeout(() => setPhase("exit"), INTRO_PHASE_MS.exit),
        window.setTimeout(() => finish(false), INTRO_PHASE_MS.done),
        window.setTimeout(() => finish(false), HARD_CAP_MS)
      );
    },
    [clearTimers, finish]
  );

  useEffect(() => {
    if (hasAutoRunRef.current) return;
    hasAutoRunRef.current = true;

    if (shouldSkipAutomaticIntro()) {
      document.documentElement.setAttribute("data-hh-intro", "skipped");
      return;
    }
    queueMicrotask(() => startSequence(false));
    return () => clearTimers();
  }, [clearTimers, startSequence]);

  useEffect(() => {
    if (phase === "hidden") return;
    const cancel = () => {
      if (runningRef.current) finish(true);
    };
    window.addEventListener("pointerdown", cancel, { passive: true, once: true });
    window.addEventListener("keydown", cancel, { passive: true, once: true });
    window.addEventListener("wheel", cancel, { passive: true, once: true });
    window.addEventListener("touchmove", cancel, { passive: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", cancel);
      window.removeEventListener("keydown", cancel);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
    };
  }, [finish, phase]);

  useEffect(() => {
    const onReplay = () => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      if (window.scrollY > 12) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      startSequence(true);
    };
    window.addEventListener(INTRO_REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, onReplay);
  }, [startSequence]);

  if (phase === "hidden") return null;

  const isExit = phase === "exit";

  return (
    <div
      data-testid="opening-intro"
      data-intro-phase={phase}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <div
        className="absolute inset-0 bg-[#F3F0E9] transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          opacity: isExit ? 0 : 1,
          transform: isExit ? "translate3d(0, -14px, 0)" : "translate3d(0, 0, 0)",
        }}
      />
      <div
        className="relative z-10 flex flex-col items-center gap-[18px] transition-all duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          opacity: isExit ? 0 : 1,
          transform: isExit ? "translate3d(0, -10px, 0)" : "translate3d(0, 0, 0)",
        }}
      >
        <BrandLogo
          tone="dark"
          decorative
          className="text-[36px] sm:text-[44px] hh-intro-wordmark"
        />
        <div className="w-[148px] border-t border-dashed border-[#C2B9AA] pt-[12px] flex flex-col items-center gap-[8px]">
          <div className="w-full h-[1.5px] bg-[#E5E0D7] overflow-hidden">
            <div className="h-full w-full bg-[#382F28] hh-intro-progress" />
          </div>
          <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#5A5D54] tabular-nums">
            Quiet hours · IST
          </span>
        </div>
      </div>
    </div>
  );
}
