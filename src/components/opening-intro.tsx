"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

export const INTRO_STORAGE_KEY = "hh_intro_seen_v7";
export const INTRO_REPLAY_EVENT = "hh:replay-intro";
const HOLD_MS = 1150;
const EXIT_MS = 420;
const HARD_CAP_MS = 2200;

export type IntroPhase = "hidden" | "show" | "exit";

function shouldSkipNow(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.getAttribute("data-hh-intro-skip") === "1") return true;
  if (window.location.pathname !== "/") return true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  try {
    if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1") return true;
  } catch {
    // ignore storage errors
  }
  return false;
}

function markSeen() {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

/**
 * Featherweight, zero-WebGL opening screen for HouseHour.
 * Uses pure CSS/SVG motion (near-zero CPU usage, silky 60 FPS everywhere).
 * Renders on frame 0 for fresh visits on `/`; instantly hidden before first paint
 * on return visits, deep links, and reduced motion.
 */
export function OpeningIntro() {
  const [phase, setPhase] = useState<IntroPhase>("show");
  const [progress, setProgress] = useState(0);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef(0);
  const runningRef = useRef(false);
  const initRef = useRef(false);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const finish = useCallback(
    (skipped = false) => {
      clearTimers();
      runningRef.current = false;
      markSeen();
      document.documentElement.setAttribute("data-hh-intro-skip", "1");
      document.documentElement.setAttribute(
        "data-hh-intro",
        skipped ? "skipped" : "done"
      );
      setPhase("hidden");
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
      markSeen();
      document.documentElement.removeAttribute("data-hh-intro-skip");
      document.documentElement.setAttribute(
        "data-hh-intro",
        isReplay ? "replay" : "playing"
      );
      setProgress(0);
      setPhase("show");

      const started = performance.now();
      const tickProgress = (now: number) => {
        if (!runningRef.current) return;
        const pct = Math.min(100, Math.round(((now - started) / HOLD_MS) * 100));
        setProgress(pct);
        if (pct < 100) rafRef.current = requestAnimationFrame(tickProgress);
      };
      rafRef.current = requestAnimationFrame(tickProgress);

      timersRef.current.push(
        window.setTimeout(() => setPhase("exit"), HOLD_MS),
        window.setTimeout(() => finish(false), HOLD_MS + EXIT_MS),
        window.setTimeout(() => finish(false), HARD_CAP_MS)
      );
    },
    [clearTimers, finish]
  );

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    if (shouldSkipNow()) {
      queueMicrotask(() => finish(true));
      return;
    }
    queueMicrotask(() => startSequence(false));
    return () => clearTimers();
  }, [clearTimers, finish, startSequence]);

  useEffect(() => {
    if (phase === "hidden") return;
    const cancel = () => {
      if (runningRef.current) finish(true);
    };
    window.addEventListener("pointerdown", cancel, { passive: true, once: true });
    window.addEventListener("keydown", cancel, { passive: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", cancel);
      window.removeEventListener("keydown", cancel);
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
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
    >
      <div
        className="absolute inset-0 bg-[#1F201C] transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: isExit ? "translate3d(0, -100%, 0)" : "translate3d(0, 0, 0)",
          backgroundImage:
            "radial-gradient(ellipse 60% 50% at 50% 44%, rgba(168,113,83,0.16) 0%, transparent 72%)",
        }}
      />

      <div
        className="relative z-10 flex flex-col items-center gap-[18px] transition-all duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          opacity: isExit ? 0 : 1,
          transform: isExit ? "translate3d(0, -20px, 0) scale(0.96)" : "translate3d(0, 0, 0)",
        }}
      >
        {/* Crisp pure-SVG quiet-hour dial with silky CSS orbit */}
        <svg viewBox="0 0 180 180" className="w-[152px] h-[152px] sm:w-[172px] sm:h-[172px]">
          <circle
            cx="90"
            cy="90"
            r="72"
            fill="none"
            stroke="rgba(244,241,234,0.14)"
            strokeWidth="1.2"
            strokeDasharray="2.5 6"
          />
          <circle
            cx="90"
            cy="90"
            r="58"
            fill="rgba(244,241,234,0.04)"
            stroke="rgba(244,241,234,0.28)"
            strokeWidth="1.5"
          />
          <g className="hh-dial-orbit">
            <path
              d="M 140 61 A 58 58 0 0 1 119 140"
              fill="none"
              stroke="#C78968"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <circle cx="119" cy="140" r="4" fill="#AAB497" />
          </g>
          <text
            x="90"
            y="95"
            textAnchor="middle"
            fill="#F4F1EA"
            fontSize="12"
            fontWeight="600"
            letterSpacing="2"
            fontFamily="ui-monospace, monospace"
          >
            2–5 PM
          </text>
        </svg>

        <BrandLogo
          tone="light"
          decorative
          className="text-[36px] sm:text-[44px] hh-intro-wordmark"
        />

        <div className="w-[180px] space-y-[7px]">
          <div className="w-full h-[1.5px] bg-[#F4F1EA]/16 overflow-hidden rounded-full">
            <div
              className="h-full bg-[#C78968] transition-[width] duration-75 ease-linear"
              style={{ width: `${Math.max(6, progress)}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#F4F1EA]/62 tabular-nums">
            <span>See you Wednesday</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
