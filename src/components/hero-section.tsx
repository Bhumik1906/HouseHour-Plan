"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { CupPosterSvg } from "@/components/hero-cup-fallback";
import type { CupSceneController } from "@/lib/hero-cup-webgl";

const DEFAULT_YAW = 0.19;
const DEFAULT_ELEV = 0.53;

/**
 * Stationary 120-tick clock dial drawn behind the rotatable cup.
 * Restrained gold markers at 12/3/6/9.
 */
function ClockDialBackdrop() {
  const ticks = Array.from({ length: 120 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 420 420"
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <circle
        cx="210"
        cy="210"
        r="192"
        fill="none"
        stroke="rgba(238, 213, 160, 0.14)"
        strokeWidth="1"
      />
      <circle
        cx="210"
        cy="210"
        r="168"
        fill="none"
        stroke="rgba(238, 213, 160, 0.08)"
        strokeWidth="1"
      />
      {ticks.map((i) => {
        const angle = (i / 120) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 30 === 0;
        const isHour = i % 10 === 0;
        const rOuter = 192;
        const rInner = isMajor ? 174 : isHour ? 180 : 186;
        const x1 = 210 + Math.cos(angle) * rOuter;
        const y1 = 210 + Math.sin(angle) * rOuter;
        const x2 = 210 + Math.cos(angle) * rInner;
        const y2 = 210 + Math.sin(angle) * rInner;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={isMajor ? "#EED5A0" : "rgba(238, 213, 160, 0.25)"}
            strokeWidth={isMajor ? 1.8 : 0.8}
          />
        );
      })}
    </svg>
  );
}

export function HeroSection() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<CupSceneController | null>(null);
  const loadingRef = useRef(false);

  const yawRef = useRef(DEFAULT_YAW);
  const elevRef = useRef(DEFAULT_ELEV);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [viewMode, setViewMode] = useState<"porcelain" | "particles">("porcelain");
  const [motionPaused, setMotionPaused] = useState(false);
  const [cursorBadge, setCursorBadge] = useState<{ visible: boolean; x: number; y: number; text: string }>({
    visible: false,
    x: 0,
    y: 0,
    text: "Drag to rotate",
  });

  // Sync motion pause to <html> so CSS keyframes, marquee, and Story stop together
  useEffect(() => {
    const html = document.documentElement;
    if (motionPaused) html.setAttribute("data-motion", "paused");
    else html.removeAttribute("data-motion");
  }, [motionPaused]);

  // Lazy-initialize Three.js strictly on interaction intent (or particle toggle)
  const ensureWebGL = useCallback(async (requestedMode?: "porcelain" | "particles") => {
    if (controllerRef.current) {
      if (requestedMode) controllerRef.current.setMode(requestedMode);
      return controllerRef.current;
    }
    if (loadingRef.current || webglFailed || !canvasRef.current || !stageRef.current) {
      return null;
    }
    loadingRef.current = true;
    try {
      const mod = await import("@/lib/hero-cup-webgl");
      const rect = stageRef.current.getBoundingClientRect();
      const ctrl = mod.createCupScene(
        canvasRef.current,
        Math.max(260, Math.round(rect.width)),
        Math.max(260, Math.round(rect.height))
      );
      ctrl.setOrientation(yawRef.current, elevRef.current);
      if (requestedMode) ctrl.setMode(requestedMode);
      controllerRef.current = ctrl;
      setWebglReady(true);
      return ctrl;
    } catch {
      setWebglFailed(true);
      return null;
    } finally {
      loadingRef.current = false;
    }
  }, [webglFailed]);

  // Clean up WebGL + handle resize & context loss safely
  useEffect(() => {
    const canvas = canvasRef.current;
    const handleLost = (e: Event) => {
      e.preventDefault();
      setWebglReady(false);
      setWebglFailed(true);
    };
    canvas?.addEventListener("webglcontextlost", handleLost);

    const onResize = () => {
      if (!controllerRef.current || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      controllerRef.current.resize(rect.width, rect.height);
    };
    window.addEventListener("resize", onResize);

    return () => {
      canvas?.removeEventListener("webglcontextlost", handleLost);
      window.removeEventListener("resize", onResize);
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setCursorBadge((prev) => ({ ...prev, text: "Rotate" }));
    void ensureWebGL(viewMode);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.pointerType === "mouse" && !motionPaused) {
      setCursorBadge({
        visible: true,
        x: e.clientX - rect.left + 14,
        y: e.clientY - rect.top + 14,
        text: draggingRef.current ? "Rotate" : "Drag to rotate",
      });
    }
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    yawRef.current += dx * 0.0085;
    elevRef.current = Math.max(0.255, Math.min(0.88, elevRef.current + dy * 0.005));
    controllerRef.current?.setOrientation(yawRef.current, elevRef.current);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setCursorBadge((prev) => ({ ...prev, text: "Drag to rotate" }));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      yawRef.current -= 0.2;
      void ensureWebGL(viewMode).then((c) => c?.setOrientation(yawRef.current, elevRef.current));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      yawRef.current += 0.2;
      void ensureWebGL(viewMode).then((c) => c?.setOrientation(yawRef.current, elevRef.current));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      elevRef.current = Math.min(0.88, elevRef.current + 0.06);
      void ensureWebGL(viewMode).then((c) => c?.setOrientation(yawRef.current, elevRef.current));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      elevRef.current = Math.max(0.255, elevRef.current - 0.06);
      void ensureWebGL(viewMode).then((c) => c?.setOrientation(yawRef.current, elevRef.current));
    } else if (e.key === "Home") {
      e.preventDefault();
      yawRef.current = DEFAULT_YAW;
      elevRef.current = DEFAULT_ELEV;
      controllerRef.current?.setOrientation(yawRef.current, elevRef.current);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      yawRef.current += 0.35;
      void ensureWebGL(viewMode).then((c) => c?.setOrientation(yawRef.current, elevRef.current));
    }
  }

  async function toggleViewMode() {
    const next = viewMode === "porcelain" ? "particles" : "porcelain";
    setViewMode(next);
    const ctrl = await ensureWebGL(next);
    ctrl?.setMode(next);
  }

  function resetCup() {
    yawRef.current = DEFAULT_YAW;
    elevRef.current = DEFAULT_ELEV;
    controllerRef.current?.setOrientation(DEFAULT_YAW, DEFAULT_ELEV);
    setViewMode("porcelain");
    controllerRef.current?.setMode("porcelain");
  }

  return (
    <section
      className="on-dark relative w-full overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 72% 44%, #184239 0%, #0E302A 38%, #081F1C 78%)",
      }}
    >
      <div className="hh-container pt-[48px] pb-[56px] md:pt-[72px] md:pb-[88px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[32px] lg:gap-[24px] items-center">
          {/* 51% Left Copy Column */}
          <div className="lg:col-span-6 space-y-[24px] relative z-10">
            <p className="text-[13px] font-medium tracking-[0.08em] uppercase text-[var(--gold)]">
              For independent cafés
            </p>
            <h1 className="font-display type-hero font-normal text-[var(--hero-cream)]">
              Turn quiet hours
              <br />
              into{" "}
              <em className="italic font-normal text-[var(--gold)]">
                return visits.
              </em>
            </h1>
            <p className="text-[16px] sm:text-[18px] leading-[1.58] text-[var(--hero-muted)] max-w-[460px]">
              Offer a return pass after a paid visit. Set a reward budget and track pass
              redemptions on quiet afternoons.
            </p>
            <div className="flex flex-wrap items-center gap-[16px] pt-[8px]">
              <a
                href="#interactive-demo"
                className="inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--gold-cta)] text-[var(--hero-deep)] text-[15px] font-semibold hover:bg-[var(--gold-cta-hover)] transition-colors duration-150"
              >
                Explore the demo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex items-center min-h-[48px] px-[8px] text-[15px] font-medium text-[var(--hero-cream)] underline underline-offset-4 decoration-[var(--gold)]/60 hover:decoration-[var(--gold)]"
              >
                How it works
              </a>
            </div>
          </div>

          {/* 49% Right Sculptural Cup & 120-Tick Dial */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative">
            <div
              ref={stageRef}
              tabIndex={0}
              role="application"
              aria-label="Interactive jade coffee cup. Drag horizontally or use arrow keys to rotate. Press Home to reset."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => setCursorBadge((prev) => ({ ...prev, visible: false }))}
              onKeyDown={handleKeyDown}
              className="relative w-full max-w-[440px] aspect-square select-none touch-pan-y rounded-full focus-visible:outline-2 focus-visible:outline-[var(--gold)] cursor-grab active:cursor-grabbing"
            >
              {/* Stationary 120-tick dial */}
              <div className="absolute inset-0">
                <ClockDialBackdrop />
              </div>

              {/* Translucent rising steam lines */}
              <svg
                viewBox="0 0 200 120"
                className="absolute left-1/2 top-[6%] -translate-x-1/2 w-[36%] h-auto pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M72 108 C64 80, 82 54, 70 22"
                  stroke="#FBF8EF"
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                  className="hh-steam-line"
                />
                <path
                  d="M100 112 C110 78, 92 48, 102 18"
                  stroke="#EED5A0"
                  strokeWidth="1.2"
                  fill="none"
                  strokeLinecap="round"
                  style={{ animationDelay: "1.8s" }}
                  className="hh-steam-line"
                />
                <path
                  d="M128 106 C120 76, 136 52, 126 26"
                  stroke="#FBF8EF"
                  strokeWidth="1.1"
                  fill="none"
                  strokeLinecap="round"
                  style={{ animationDelay: "3.4s" }}
                  className="hh-steam-line"
                />
              </svg>

              {/* Floating wrapper for immediate SVG poster + progressive Three.js canvas */}
              <div className="relative w-full h-full hh-float">
                <div
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    webglReady ? "opacity-0 pointer-events-none" : "opacity-100"
                  }`}
                >
                  <CupPosterSvg />
                </div>
                <canvas
                  ref={canvasRef}
                  className={`w-full h-full block transition-opacity duration-500 ${
                    webglReady ? "opacity-100" : "opacity-0"
                  }`}
                />
              </div>

              {/* Subtle fine-pointer cursor badge */}
              {cursorBadge.visible && (
                <span
                  aria-hidden="true"
                  className="hidden lg:inline-flex pointer-events-none absolute z-20 px-[12px] py-[4px] rounded-full bg-[var(--hero-deep)]/90 border border-[var(--gold)]/40 text-[12px] font-medium text-[var(--gold)] whitespace-nowrap"
                  style={{
                    left: `${Math.min(310, Math.max(8, cursorBadge.x))}px`,
                    top: `${Math.min(360, Math.max(8, cursorBadge.y))}px`,
                  }}
                >
                  {cursorBadge.text}
                </span>
              )}
            </div>

            {/* Restrained glass art controls */}
            <div className="mt-[16px] flex flex-wrap items-center justify-center gap-[8px]">
              {!webglFailed && (
                <button
                  type="button"
                  onClick={toggleViewMode}
                  className="inline-flex items-center gap-[6px] min-h-[40px] px-[16px] rounded-full bg-[#0e302a]/80 backdrop-blur-md border border-[var(--hero-rule)] text-[13px] font-medium text-[var(--hero-cream)] hover:border-[var(--gold)]/60 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                  {viewMode === "porcelain" ? "Particle view" : "Porcelain view"}
                </button>
              )}
              <button
                type="button"
                onClick={resetCup}
                aria-label="Reset cup angle"
                className="inline-flex items-center gap-[6px] min-h-[40px] px-[14px] rounded-full bg-[#0e302a]/80 backdrop-blur-md border border-[var(--hero-rule)] text-[13px] font-medium text-[var(--hero-cream)] hover:border-[var(--gold)]/60 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                aria-pressed={motionPaused}
                onClick={() => setMotionPaused((v) => !v)}
                className="inline-flex items-center gap-[6px] min-h-[40px] px-[14px] rounded-full bg-[#0e302a]/80 backdrop-blur-md border border-[var(--hero-rule)] text-[13px] font-medium text-[var(--hero-cream)] hover:border-[var(--gold)]/60 transition-colors"
              >
                {motionPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Resume motion
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    Pause motion
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle header anchor bridge for secondary pilot route */}
      <div className="border-t border-[var(--hero-rule)] bg-[var(--hero-deep)]/60">
        <div className="hh-container py-[12px] flex flex-wrap items-center justify-between gap-[12px] text-[13px] text-[var(--hero-muted)]">
          <span>Return passes for independent cafés · Vadodara</span>
          <Link
            href="/pilot?plan=automate"
            className="text-[var(--gold)] hover:underline underline-offset-4 font-medium"
          >
            Request a pilot →
          </Link>
        </div>
      </div>
    </section>
  );
}
