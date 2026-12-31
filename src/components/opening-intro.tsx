"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

export const INTRO_STORAGE_KEY = "hh_intro_seen_v1";
export const INTRO_REPLAY_EVENT = "hh:replay-intro";
const HARD_CAP_MS = 1300;
const INTRO_PHASE_MS = {
  sweepStart: 180,
  handoffStart: 480,
  settleStart: 800,
  done: 1120,
} as const;

export type IntroPhase = "hidden" | "ring" | "sweep" | "handoff" | "settle";

function shouldSkipAutomaticIntro(): boolean {
  if (typeof window === "undefined") return true;
  if (window.location.pathname !== "/") return true;
  // Skip on deep links or explicit view queries
  if (window.location.hash && window.location.hash.length > 1) return true;
  if (window.location.search && window.location.search.includes("view=")) return true;
  // Respect reduced motion
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  // Respect Save-Data
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  // Once per browsing session
  try {
    if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1") return true;
  } catch {
    // Storage blocked — play fail-open once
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
 * Branded first-visit opening sequence (0–1,120 ms, hard-capped at 1,300 ms).
 * Pure inline SVG + CSS transforms. Never depends on Three.js, image decode,
 * or network. Fail-open: never locks scroll, never traps focus, never intercepts
 * clicks. Skips immediately on any visitor interaction.
 */
export function OpeningIntro({
  onPhaseChange,
}: {
  onPhaseChange?: (phase: IntroPhase) => void;
}) {
  const [phase, setPhase] = useState<IntroPhase>("hidden");
  const timersRef = useRef<number[]>([]);
  const runningRef = useRef(false);
  const hasAutoRunRef = useRef(false);
  const ignoringProgrammaticScrollRef = useRef(false);
  const onPhaseChangeRef = useRef(onPhaseChange);

  // Keep latest callback in a ref so parent re-renders never restart the intro
  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const updatePhase = useCallback((next: IntroPhase) => {
    setPhase(next);
    onPhaseChangeRef.current?.(next);
  }, []);

  const finish = useCallback(
    (skipped = false) => {
      clearTimers();
      runningRef.current = false;
      markIntroSeen();
      updatePhase("hidden");
      if (skipped) {
        document.documentElement.removeAttribute("data-hh-intro");
      } else {
        document.documentElement.setAttribute("data-hh-intro", "done");
      }
    },
    [clearTimers, updatePhase]
  );

  const startSequence = useCallback(
    (isReplay = false) => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        finish(true);
        return;
      }
      clearTimers();
      runningRef.current = true;
      // Mark seen immediately on start so StrictMode / remounts never loop it
      markIntroSeen();
      document.documentElement.setAttribute(
        "data-hh-intro",
        isReplay ? "replay" : "playing"
      );
      updatePhase("ring");

      timersRef.current.push(
        window.setTimeout(() => updatePhase("sweep"), INTRO_PHASE_MS.sweepStart),
        window.setTimeout(() => updatePhase("handoff"), INTRO_PHASE_MS.handoffStart),
        window.setTimeout(() => updatePhase("settle"), INTRO_PHASE_MS.settleStart),
        window.setTimeout(() => finish(false), INTRO_PHASE_MS.done),
        window.setTimeout(() => finish(false), HARD_CAP_MS)
      );
    },
    [clearTimers, finish, updatePhase]
  );

  // Automatic first-visit run — executes ONCE per mount, immune to parent renders
  useEffect(() => {
    if (hasAutoRunRef.current) return;
    hasAutoRunRef.current = true;

    const testWindow = window as Window & { __HH_INTRO_FROZEN_PHASE__?: IntroPhase };
    if (testWindow.__HH_INTRO_FROZEN_PHASE__) {
      const frozen = testWindow.__HH_INTRO_FROZEN_PHASE__;
      runningRef.current = true;
      document.documentElement.setAttribute("data-hh-intro", "playing");
      queueMicrotask(() => updatePhase(frozen));
      return;
    }

    if (shouldSkipAutomaticIntro()) {
      document.documentElement.setAttribute("data-hh-intro", "skipped");
      return;
    }

    queueMicrotask(() => startSequence(false));

    return () => {
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cancel immediately on any user interaction without intercepting it
  useEffect(() => {
    if (phase === "hidden") return;

    const handleCancel = () => {
      if (!runningRef.current) return;
      finish(true);
    };

    const handleScroll = () => {
      if (ignoringProgrammaticScrollRef.current) return;
      // Ignore synthetic trailing scroll events when already settled at top
      if (window.scrollY <= 8) return;
      handleCancel();
    };

    window.addEventListener("pointerdown", handleCancel, { passive: true, once: true });
    window.addEventListener("keydown", handleCancel, { passive: true, once: true });
    window.addEventListener("wheel", handleCancel, { passive: true, once: true });
    window.addEventListener("touchmove", handleCancel, { passive: true, once: true });
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", handleCancel);
      window.removeEventListener("keydown", handleCancel);
      window.removeEventListener("wheel", handleCancel);
      window.removeEventListener("touchmove", handleCancel);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [finish, phase]);

  // Replay handler triggered from footer "Replay intro"
  useEffect(() => {
    const handleReplay = () => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

      const startAtTop = () => {
        startSequence(true);
        // Keep ignoring residual programmatic smooth-scroll completion events briefly
        window.setTimeout(() => {
          ignoringProgrammaticScrollRef.current = false;
        }, 300);
      };

      if (window.scrollY > 12) {
        ignoringProgrammaticScrollRef.current = true;
        window.scrollTo({ top: 0, behavior: "smooth" });
        const startedAt = Date.now();
        const checkTop = () => {
          if (window.scrollY <= 8 || Date.now() - startedAt > 750) {
            window.scrollTo(0, 0);
            window.setTimeout(startAtTop, 60);
          } else {
            window.requestAnimationFrame(checkTop);
          }
        };
        window.requestAnimationFrame(checkTop);
      } else {
        startAtTop();
      }
    };

    window.addEventListener(INTRO_REPLAY_EVENT, handleReplay);
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, handleReplay);
  }, [startSequence]);

  if (phase === "hidden") return null;

  const isHandoffOrSettle = phase === "handoff" || phase === "settle";
  const isSettle = phase === "settle";

  return (
    <div
      data-testid="opening-intro"
      data-intro-phase={phase}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      {/* Espresso backdrop that dissolves cleanly once the window light opens */}
      <div
        className="absolute inset-0 bg-[#1B1410] transition-opacity duration-300 ease-out"
        style={{
          opacity: isSettle ? 0 : isHandoffOrSettle ? 0.34 : 0.96,
        }}
      />

      {/* Diagonal band of golden afternoon window light sweeping across the table (480–800 ms) */}
      {(phase === "handoff" || phase === "settle") && (
        <div
          className="hh-intro-light-beam absolute -inset-y-1/3 left-0 w-[55%]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(245, 214, 154, 0.24) 45%, rgba(245, 214, 154, 0.48) 55%, transparent 100%)",
          }}
        />
      )}

      {/* Centered-to-saucer ring + clock hand sweeping 2 -> 5 o'clock */}
      <div
        className="absolute left-1/2 top-1/2 transition-all duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: isHandoffOrSettle
            ? "translate(calc(-50% + 17vw), calc(-50% - 7vh)) scale(1.12)"
            : "translate(-50%, -50%) scale(1)",
          opacity: isSettle ? 0 : 1,
        }}
      >
        <div className="relative flex flex-col items-center gap-5">
          <svg
            viewBox="0 0 120 120"
            className="w-[152px] h-[152px] sm:w-[184px] sm:h-[184px]"
          >
            {/* Subtle complete coffee-ring rim base visible on frame 0 */}
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="rgba(213, 171, 103, 0.32)"
              strokeWidth="1.5"
            />
            {/* Primary traced brass ring stroke (0–180+ ms) */}
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#D5AB67"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              className="hh-intro-ring"
            />
            {/* Highlighted 2 -> 5 pm arc */}
            <path
              d="M 103.3 35.0 A 50 50 0 0 1 85.0 103.3"
              fill="none"
              stroke="#E9C887"
              strokeWidth="4"
              strokeLinecap="round"
              className="hh-intro-sector"
            />
            {/* 2 and 5 o'clock optical ticks */}
            <line x1="98.1" y1="38.0" x2="106.8" y2="33.0" stroke="#F6F1E7" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="82.0" y1="98.1" x2="87.0" y2="106.8" stroke="#F6F1E7" strokeWidth="1.6" strokeLinecap="round" />
            <text
              x="111"
              y="32"
              fill="#D5AB67"
              fontSize="9"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="central"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              2
            </text>
            <text
              x="90"
              y="112"
              fill="#D5AB67"
              fontSize="9"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="central"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              5
            </text>
            <g className="hh-intro-hand">
              <line x1="60" y1="60" x2="60" y2="20" stroke="#F6F1E7" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="60" cy="20" r="2.6" fill="#E0653C" />
            </g>
            <circle cx="60" cy="60" r="3" fill="#D5AB67" />
          </svg>

          <div
            className="transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              opacity: isHandoffOrSettle ? 0 : 1,
              transform: isHandoffOrSettle ? "translateY(-14px) scale(0.92)" : "translateY(0)",
            }}
          >
            <BrandLogo tone="light" decorative className="h-[22px] sm:h-[26px] w-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
