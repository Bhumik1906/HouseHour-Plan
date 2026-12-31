"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { CupPosterSvg } from "@/components/hero-cup-fallback";
import type { CupSceneController } from "@/lib/hero-cup-webgl";
import type { Canvas2DCupController } from "@/lib/hero-cup-canvas2d";

const DEFAULT_YAW = 0.19;
const DEFAULT_ELEV = 0.53;

/**
 * Stationary 120-tick clock dial drawn behind the cup.
 * Highlights the 2 pm – 5 pm quiet-hour sector (60° to 150° from 12 o'clock)
 * in warm champagne gold to tie the dial directly to the Wednesday return pass.
 */
function ClockDialBackdrop() {
  const ticks = Array.from({ length: 120 }, (_, i) => i);
  // 2 pm = 60° clockwise from 12 (-30° standard); 5 pm = 150° clockwise from 12 (60° standard)
  const rArc = 240;
  const startRad = (60 - 90) * (Math.PI / 180);
  const endRad = (150 - 90) * (Math.PI / 180);
  const sx = 280 + Math.cos(startRad) * rArc;
  const sy = 280 + Math.sin(startRad) * rArc;
  const ex = 280 + Math.cos(endRad) * rArc;
  const ey = 280 + Math.sin(endRad) * rArc;

  return (
    <svg
      viewBox="0 0 560 560"
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <circle
        cx="280"
        cy="280"
        r="256"
        fill="none"
        stroke="rgba(238, 213, 160, 0.12)"
        strokeWidth="1"
      />
      <circle
        cx="280"
        cy="280"
        r="224"
        fill="none"
        stroke="rgba(238, 213, 160, 0.06)"
        strokeWidth="1"
      />
      {/* Highlighted 2 pm – 5 pm offer window arc */}
      <path
        d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${rArc} ${rArc} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`}
        fill="none"
        stroke="#EED5A0"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      {ticks.map((i) => {
        const angle = (i / 120) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 30 === 0;
        const isHour = i % 10 === 0;
        const inWindow = i >= 20 && i <= 50; // 2:00 – 5:00 sector
        const rOuter = 256;
        const rInner = isMajor ? 234 : isHour ? 241 : 248;
        const x1 = 280 + Math.cos(angle) * rOuter;
        const y1 = 280 + Math.sin(angle) * rOuter;
        const x2 = 280 + Math.cos(angle) * rInner;
        const y2 = 280 + Math.sin(angle) * rInner;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={inWindow || isMajor ? "#EED5A0" : "rgba(238, 213, 160, 0.22)"}
            strokeWidth={isMajor ? 2 : inWindow && isHour ? 1.5 : 0.9}
          />
        );
      })}
    </svg>
  );
}

/** Delicate tapered translucent steam wisps fading well below the headline. */
function SteamWisps() {
  return (
    <svg
      viewBox="0 0 240 120"
      className="absolute left-1/2 top-[3%] -translate-x-1/2 w-[38%] h-auto pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hh-wisp-a" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#FBF8EF" stopOpacity="0" />
          <stop offset="35%" stopColor="#FBF8EF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FBF8EF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hh-wisp-b" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#EED5A0" stopOpacity="0" />
          <stop offset="40%" stopColor="#EED5A0" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#EED5A0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M86 112 C74 86, 98 62, 82 22 C86 22, 108 58, 92 112 Z"
        fill="url(#hh-wisp-a)"
        className="hh-steam-line"
      />
      <path
        d="M126 114 C140 84, 114 54, 130 16 C135 16, 152 58, 134 114 Z"
        fill="url(#hh-wisp-b)"
        style={{ animationDelay: "1.9s" }}
        className="hh-steam-line"
      />
    </svg>
  );
}

type RendererKind = "idle" | "webgl" | "canvas2d" | "none";

export function HeroSection() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglCtrlRef = useRef<CupSceneController | null>(null);
  const canvas2dCtrlRef = useRef<Canvas2DCupController | null>(null);
  const loadingRef = useRef(false);

  const yawRef = useRef(DEFAULT_YAW);
  const elevRef = useRef(DEFAULT_ELEV);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [rendererKind, setRendererKind] = useState<RendererKind>("idle");
  const [viewMode, setViewMode] = useState<"porcelain" | "particles">("porcelain");
  const [hasInteracted, setHasInteracted] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [cursorBadge, setCursorBadge] = useState<{
    visible: boolean;
    x: number;
    y: number;
    text: string;
  }>({
    visible: false,
    x: 0,
    y: 0,
    text: "Drag to rotate",
  });

  // Sync motion pause to <html> so CSS keyframes and Story pause cleanly
  useEffect(() => {
    const html = document.documentElement;
    if (motionPaused) html.setAttribute("data-motion", "paused");
    else html.removeAttribute("data-motion");
  }, [motionPaused]);

  const disposeActive = useCallback(() => {
    webglCtrlRef.current?.dispose();
    webglCtrlRef.current = null;
    canvas2dCtrlRef.current?.dispose();
    canvas2dCtrlRef.current = null;
  }, []);

  /**
   * Initializes WebGL when available; otherwise seamlessly drops to the Canvas 2D
   * projected point-cloud silhouette so Particle view & drag ALWAYS work cleanly.
   */
  const ensureRenderer = useCallback(
    async (requestedMode: "porcelain" | "particles"): Promise<RendererKind> => {
      if (webglCtrlRef.current) {
        webglCtrlRef.current.setMode(requestedMode);
        webglCtrlRef.current.setOrientation(yawRef.current, elevRef.current);
        return "webgl";
      }
      if (canvas2dCtrlRef.current) {
        canvas2dCtrlRef.current.setOrientation(yawRef.current, elevRef.current);
        return "canvas2d";
      }
      if (loadingRef.current || !canvasRef.current || !stageRef.current) {
        return rendererKind;
      }

      loadingRef.current = true;
      const rect = stageRef.current.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));

      // Try WebGL first; guard cleanly against software-disabled WebGL environments
      if (rendererKind !== "canvas2d" && rendererKind !== "none") {
        try {
          const mod = await import("@/lib/hero-cup-webgl");
          const ctrl = mod.createCupScene(canvasRef.current, w, h);
          ctrl.setOrientation(yawRef.current, elevRef.current);
          ctrl.setMode(requestedMode);
          webglCtrlRef.current = ctrl;
          setRendererKind("webgl");
          loadingRef.current = false;
          return "webgl";
        } catch {
          // Fall through cleanly to Canvas 2D point cloud!
        }
      }

      try {
        const mod2d = await import("@/lib/hero-cup-canvas2d");
        const ctrl2d = mod2d.createCanvas2DCup(canvasRef.current, w, h);
        ctrl2d.setOrientation(yawRef.current, elevRef.current);
        canvas2dCtrlRef.current = ctrl2d;
        setRendererKind("canvas2d");
        loadingRef.current = false;
        return "canvas2d";
      } catch {
        setRendererKind("none");
        loadingRef.current = false;
        return "none";
      }
    },
    [rendererKind]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const handleLost = (e: Event) => {
      e.preventDefault();
      webglCtrlRef.current?.dispose();
      webglCtrlRef.current = null;
      setRendererKind("idle");
    };
    canvas?.addEventListener("webglcontextlost", handleLost);

    const onResize = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      webglCtrlRef.current?.resize(rect.width, rect.height);
      canvas2dCtrlRef.current?.resize(rect.width, rect.height);
    };
    window.addEventListener("resize", onResize);

    return () => {
      canvas?.removeEventListener("webglcontextlost", handleLost);
      window.removeEventListener("resize", onResize);
      disposeActive();
    };
  }, [disposeActive]);

  const canRotate = rendererKind !== "none";
  const showCanvas =
    rendererKind === "webgl" || (rendererKind === "canvas2d" && viewMode === "particles");

  function applyOrientation(y: number, e: number) {
    yawRef.current = y;
    elevRef.current = Math.max(0.255, Math.min(0.88, e));
    webglCtrlRef.current?.setOrientation(yawRef.current, elevRef.current);
    canvas2dCtrlRef.current?.setOrientation(yawRef.current, elevRef.current);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!canRotate) return;
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHasInteracted(true);
    setCursorBadge((prev) => ({ ...prev, text: "Rotate" }));
    void ensureRenderer(viewMode);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!canRotate) return;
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
    applyOrientation(yawRef.current + dx * 0.0085, elevRef.current + dy * 0.005);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setCursorBadge((prev) => ({ ...prev, text: "Drag to rotate" }));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!canRotate) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setHasInteracted(true);
      void ensureRenderer(viewMode).then(() => applyOrientation(yawRef.current - 0.2, elevRef.current));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setHasInteracted(true);
      void ensureRenderer(viewMode).then(() => applyOrientation(yawRef.current + 0.2, elevRef.current));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHasInteracted(true);
      void ensureRenderer(viewMode).then(() => applyOrientation(yawRef.current, elevRef.current + 0.06));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHasInteracted(true);
      void ensureRenderer(viewMode).then(() => applyOrientation(yawRef.current, elevRef.current - 0.06));
    } else if (e.key === "Home") {
      e.preventDefault();
      applyOrientation(DEFAULT_YAW, DEFAULT_ELEV);
      setHasInteracted(false);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setHasInteracted(true);
      void ensureRenderer(viewMode).then(() => applyOrientation(yawRef.current + 0.35, elevRef.current));
    }
  }

  async function toggleViewMode() {
    const next = viewMode === "porcelain" ? "particles" : "porcelain";
    setViewMode(next);
    setHasInteracted(true);
    const kind = await ensureRenderer(next);
    if (kind === "webgl") {
      webglCtrlRef.current?.setMode(next);
    }
  }

  function resetCup() {
    applyOrientation(DEFAULT_YAW, DEFAULT_ELEV);
    setViewMode("porcelain");
    webglCtrlRef.current?.setMode("porcelain");
    setHasInteracted(false);
  }

  return (
    <section
      className="on-dark relative w-full overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 70% 42%, #19453c 0%, #0E302A 38%, #081F1C 76%)",
      }}
    >
      <div className="hh-container pt-[40px] pb-[32px] md:pt-[56px] md:pb-[40px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] lg:gap-[24px] items-center">
          {/* 51% Left Copy Column */}
          <div className="lg:col-span-6 space-y-[24px] relative z-10">
            <h1 className="font-display type-hero font-normal text-[var(--hero-cream)]">
              Turn quiet hours
              <br />
              into{" "}
              <em className="italic font-normal text-[var(--gold)]">
                return visits.
              </em>
            </h1>
            <p className="text-[16px] sm:text-[18px] leading-[1.58] text-[var(--hero-muted)] max-w-[460px]">
              After they pay, give guests a pass for your quieter hours. You choose the
              reward, set a limit and see how many passes come back.
            </p>
            <div className="flex flex-wrap items-center gap-[16px] pt-[8px]">
              <a
                href="#interactive-demo"
                className="inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[28px] rounded-full bg-[var(--gold-cta)] text-[var(--hero-deep)] text-[15px] font-semibold hover:bg-[var(--gold-cta-hover)] transition-colors duration-150"
              >
                Try a Wednesday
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

          {/* 49% Right Wide Sculptural Cup Stage (~560px desktop, ~90vw phone) */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative">
            <div
              ref={stageRef}
              tabIndex={canRotate ? 0 : undefined}
              role={canRotate ? "application" : "img"}
              aria-label="Fluted jade coffee cup inside a 2 pm to 5 pm return window dial. Drag horizontally or use arrow keys to rotate."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => setCursorBadge((prev) => ({ ...prev, visible: false }))}
              onKeyDown={handleKeyDown}
              className={`relative w-[90vw] max-w-[560px] lg:w-full aspect-square select-none touch-pan-y rounded-full focus-visible:outline-2 focus-visible:outline-[var(--gold)] ${
                canRotate ? "cursor-grab active:cursor-grabbing" : ""
              }`}
            >
              {/* Stationary 120-tick dial with gold 2–5 pm offer arc */}
              <div className="absolute inset-0">
                <ClockDialBackdrop />
              </div>

              {/* Translucent tapered wisps fading well below heading */}
              <SteamWisps />

              {/* Immediate wide SVG poster + progressive WebGL / Canvas 2D layer */}
              <div className="relative w-full h-full hh-float">
                <div
                  className={`absolute inset-0 transition-opacity duration-300 ${
                    showCanvas ? "opacity-0 pointer-events-none" : "opacity-100"
                  }`}
                >
                  <CupPosterSvg />
                </div>
                <canvas
                  ref={canvasRef}
                  className={`w-full h-full block transition-opacity duration-300 ${
                    showCanvas ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
                />
              </div>

              {/* Cursor badge strictly over working artwork on fine pointers */}
              {canRotate && cursorBadge.visible && (
                <span
                  aria-hidden="true"
                  className="hidden lg:inline-flex pointer-events-none absolute z-20 px-[12px] py-[4px] rounded-full bg-[var(--hero-deep)]/90 border border-[var(--gold)]/40 text-[12px] font-medium text-[var(--gold)] whitespace-nowrap"
                  style={{
                    left: `${Math.min(410, Math.max(8, cursorBadge.x))}px`,
                    top: `${Math.min(460, Math.max(8, cursorBadge.y))}px`,
                  }}
                >
                  {cursorBadge.text}
                </span>
              )}
            </div>

            {/* Quiet edge controls: single mode switch + 44px pause icon (+ Reset only after interaction) */}
            {canRotate && (
              <div className="mt-[8px] flex items-center justify-center gap-[8px]">
                <button
                  type="button"
                  onClick={toggleViewMode}
                  aria-pressed={viewMode === "particles"}
                  className="inline-flex items-center gap-[6px] min-h-[44px] px-[18px] rounded-full bg-[#0e302a]/85 backdrop-blur-md border border-[var(--hero-rule)] text-[13px] font-medium text-[var(--hero-cream)] hover:border-[var(--gold)]/60 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                  {viewMode === "porcelain" ? "Particle view" : "Porcelain view"}
                </button>
                <button
                  type="button"
                  aria-pressed={motionPaused}
                  aria-label={motionPaused ? "Resume motion" : "Pause motion"}
                  onClick={() => setMotionPaused((v) => !v)}
                  className="inline-flex items-center justify-center h-[44px] w-[44px] rounded-full bg-[#0e302a]/85 backdrop-blur-md border border-[var(--hero-rule)] text-[var(--hero-cream)] hover:border-[var(--gold)]/60 transition-colors"
                >
                  {motionPaused ? (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                {hasInteracted && (
                  <button
                    type="button"
                    onClick={resetCup}
                    aria-label="Reset cup angle"
                    className="inline-flex items-center gap-[6px] min-h-[44px] px-[14px] rounded-full bg-[#0e302a]/85 backdrop-blur-md border border-[var(--hero-rule)] text-[13px] font-medium text-[var(--hero-cream)] hover:border-[var(--gold)]/60 transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Lower-edge handoff: peek of the exact Wednesday guest ticket before explanation begins */}
        <a
          href="#interactive-demo"
          className="mt-[28px] md:mt-[12px] max-w-[520px] flex items-center justify-between gap-[16px] px-[20px] py-[14px] rounded-t-[18px] bg-[var(--hero-mid)]/95 border border-b-0 border-[var(--gold)]/35 hover:border-[var(--gold)]/70 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-semibold tracking-[0.04em] text-[var(--gold)] tabular-nums">
              Wed 6 Jan · 2–5 pm IST
            </p>
            <p className="text-[14px] sm:text-[15px] text-[var(--hero-cream)] truncate">
              A mini brownie with two cold coffees
            </p>
          </div>
          <span className="text-[13px] font-semibold text-[var(--gold)] shrink-0 whitespace-nowrap">
            See pass ↓
          </span>
        </a>
      </div>
    </section>
  );
}
