"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Rotate3d } from "lucide-react";
import type { PaperPassController } from "@/lib/hero-pass-webgl";

/**
 * Interactive Return Pass card resting on the sunlit café table.
 *
 * - Always renders crisp, server-rendered accessible DOM text (never relies on WebGL texture).
 * - Progressive lazy-loaded Three.js paper-curl plane enhances drag/tilt/flip behind the text
 *   only after user intent or idle capacity, with ZERO idle GPU loop.
 * - Full keyboard/touch fallback via "View terms" / "Back to pass".
 * - "See pass" opens the Guest demo view cleanly (distinct from "View terms").
 */
export function InteractivePassCard({
  entering = false,
  compact = false,
}: {
  entering?: boolean;
  compact?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctrlRef = useRef<PaperPassController | null>(null);
  const loadingRef = useRef(false);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const mountedRef = useRef(true);

  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [webglReady, setWebglReady] = useState(false);
  const [cursorLabel, setCursorLabel] = useState<{
    visible: boolean;
    x: number;
    y: number;
    text: string;
  }>({ visible: false, x: 0, y: 0, text: "Lift" });

  const ensureWebgl = useCallback(async () => {
    if (ctrlRef.current || loadingRef.current || !canvasRef.current || !wrapRef.current) {
      return;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    loadingRef.current = true;
    try {
      const rect = wrapRef.current.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) return;
      const mod = await import("@/lib/hero-pass-webgl");
      if (!mountedRef.current || !canvasRef.current) return;
      const ctrl = mod.createPaperPassScene(
        canvasRef.current,
        Math.round(rect.width + 24),
        Math.round(rect.height + 24)
      );
      ctrl.setFlipped(flipped);
      ctrlRef.current = ctrl;
      setWebglReady(true);
    } catch {
      // Graceful CSS 3D fallback — never breaks or leaves a blank hole
    } finally {
      loadingRef.current = false;
    }
  }, [flipped]);

  useEffect(() => {
    mountedRef.current = true;
    const canvas = canvasRef.current;

    const handleLost = (e: Event) => {
      e.preventDefault();
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
      setWebglReady(false);
    };
    canvas?.addEventListener("webglcontextlost", handleLost);

    const onResize = () => {
      if (!wrapRef.current || !ctrlRef.current) return;
      const r = wrapRef.current.getBoundingClientRect();
      ctrlRef.current.resize(Math.round(r.width + 24), Math.round(r.height + 24));
    };
    window.addEventListener("resize", onResize);

    // Pause cleanly if scrolled offscreen
    const io =
      typeof IntersectionObserver !== "undefined" && wrapRef.current
        ? new IntersectionObserver((entries) => {
            if (!entries[0]?.isIntersecting) {
              setTilt({ x: 0, y: 0 });
              ctrlRef.current?.setTilt(0, 0, 0);
            }
          })
        : null;
    if (io && wrapRef.current) io.observe(wrapRef.current);

    return () => {
      mountedRef.current = false;
      canvas?.removeEventListener("webglcontextlost", handleLost);
      window.removeEventListener("resize", onResize);
      io?.disconnect();
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
  }, []);

  function applyTilt(nx: number, ny: number, lift = 0) {
    const cx = Math.max(-1, Math.min(1, nx));
    const cy = Math.max(-1, Math.min(1, ny));
    setTilt({ x: cx, y: cy });
    ctrlRef.current?.setTilt(cx, cy, lift);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Don't drag when clicking inner buttons or links
    if ((e.target as HTMLElement).closest("a, button")) return;
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setCursorLabel((prev) => ({ ...prev, text: "Turn" }));
    void ensureWebgl();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.pointerType === "mouse") {
      setCursorLabel({
        visible: true,
        x: e.clientX - rect.left + 12,
        y: e.clientY - rect.top - 24,
        text: draggingRef.current ? "Turn" : "Lift",
      });
    }
    if (draggingRef.current) {
      const dx = (e.clientX - lastPtrRef.current.x) / Math.max(120, rect.width * 0.6);
      const dy = (e.clientY - lastPtrRef.current.y) / Math.max(120, rect.height * 0.6);
      applyTilt(dx, -dy, 1);
    } else if (e.pointerType === "mouse") {
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.7;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 0.7;
      applyTilt(nx, -ny, 0.25);
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    applyTilt(0, 0, 0);
    setCursorLabel((prev) => ({ ...prev, text: "Lift" }));
  }

  function handleFlip() {
    void ensureWebgl();
    setFlipped((prev) => {
      const next = !prev;
      ctrlRef.current?.setFlipped(next);
      ctrlRef.current?.triggerFlecks();
      return next;
    });
  }

  function handleSeePassClick() {
    // Signal Guest view intent directly before hash anchor scroll
    window.dispatchEvent(new CustomEvent("hh:demo-view", { detail: { role: "guest" } }));
  }

  const restRotate = compact ? -1.4 : -2.6;
  const rx = tilt.y * 9;
  const ry = tilt.x * 11;

  return (
    <div
      ref={wrapRef}
      data-testid="hero-pass-card"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        draggingRef.current = false;
        applyTilt(0, 0, 0);
        setCursorLabel((prev) => ({ ...prev, visible: false }));
      }}
      className={`relative select-none ${entering ? "hh-pass-entering" : ""}`}
      style={
        {
          "--pass-rest-rot": `${restRotate}deg`,
          perspective: "1100px",
          transform: `rotate(${restRotate}deg)`,
        } as React.CSSProperties
      }
    >
      {/* Subtle decorative WebGL paper-curl enhancement layer behind DOM text */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[12px] w-[calc(100%+24px)] h-[calc(100%+24px)] transition-opacity duration-300 ${
          webglReady ? "opacity-65" : "opacity-0"
        }`}
      />

      {/* Real tactile paper card (front/back) with aligned accessible DOM text */}
      <article
        className="relative rounded-[18px] transition-transform duration-200 ease-[var(--ease-press)] shadow-[0_24px_48px_-14px_rgba(27,20,16,0.52),0_8px_18px_-8px_rgba(27,20,16,0.34)]"
        style={{
          transform: `rotateX(${rx}deg) rotateY(${ry}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        <div
          className={`hh-paper-card relative overflow-hidden rounded-[18px] border border-[#C9B99F] text-[var(--ink)] ${
            compact ? "p-[18px]" : "p-[22px] sm:p-[24px]"
          }`}
        >
          {/* Incomplete cup-ring punched arc along the left edge matching the saucer */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-[15px] top-1/2 -translate-y-1/2 w-[30px] h-[30px] rounded-full bg-[#3A2B1D]/55 shadow-[inset_-1px_0_0_rgba(33,27,23,0.22)] ring-1 ring-[#D5AB67]/50"
          />

          {/* Subtle printed brass watermark arc in upper right corner */}
          <svg
            viewBox="0 0 64 64"
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-2 w-[68px] h-[68px] opacity-40"
          >
            <circle cx="36" cy="28" r="24" fill="none" stroke="#9D722F" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M 56.8 16 A 24 24 0 0 1 48 48.8" fill="none" stroke="#A63E20" strokeWidth="2.4" strokeLinecap="round" />
          </svg>

          {!flipped ? (
            <div className={`relative pl-[12px] ${compact ? "space-y-[10px]" : "space-y-[14px]"}`}>
              {/* Top line: date window + clear Sample designation */}
              <div className="flex items-center justify-between gap-[10px]">
                <p className="text-[12px] sm:text-[13px] font-semibold tracking-[0.02em] text-[var(--accent)] tabular-nums">
                  Wednesday · 2–5 pm IST
                </p>
                <span className="inline-flex items-center px-[8px] py-[2px] rounded-full border border-[var(--border-strong)] bg-[#F6F1E7] text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)] shrink-0">
                  Sample
                </span>
              </div>

              {/* Actual offer headline */}
              <div>
                <h2
                  className={`font-display font-normal text-[var(--ink)] leading-[1.1] tracking-[-0.015em] ${
                    compact ? "text-[22px]" : "text-[23px] min-[380px]:text-[25px] sm:text-[27px]"
                  }`}
                >
                  Two cold coffees.
                  <br />
                  <span className="min-[380px]:whitespace-nowrap">One mini brownie on us.</span>
                </h2>
                <p className="text-[12px] text-[var(--ink-muted)] mt-[6px]">
                  Alkapuri Roast House · Example invitation
                </p>
              </div>

              {/* Perforation rule */}
              <div className="border-t border-dashed border-[#BFA98B]" />

              {/* Distinct actions: "See pass" -> Guest demo; "View terms" -> flips pass */}
              <div className="flex items-center justify-between gap-[10px]">
                <Link
                  href="/?view=guest#interactive-demo"
                  onClick={handleSeePassClick}
                  className="hh-press inline-flex items-center gap-[6px] min-h-[38px] px-[14px] rounded-full bg-[var(--ink)] text-[var(--bg)] text-[13px] font-semibold hover:bg-[var(--accent)] whitespace-nowrap"
                >
                  See pass
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={handleFlip}
                  aria-expanded={flipped}
                  className="hh-press inline-flex items-center gap-[5px] min-h-[38px] px-[10px] rounded-full text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[#ECE4D5] whitespace-nowrap"
                >
                  <Rotate3d className="h-3.5 w-3.5" aria-hidden="true" />
                  View terms
                </button>
              </div>
            </div>
          ) : (
            <div className={`relative pl-[12px] ${compact ? "space-y-[10px]" : "space-y-[12px]"}`}>
              <div className="flex items-center justify-between gap-[8px]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                  Return conditions · Sample
                </p>
                <span className="text-[11px] font-medium text-[var(--ink-muted)] tabular-nums">
                  Wed 6 Jan
                </span>
              </div>

              <ul className="space-y-[6px] text-[13px] leading-snug text-[var(--ink)]">
                <li className="flex gap-[8px]">
                  <span aria-hidden="true" className="text-[var(--accent)] font-bold">·</span>
                  <span>Valid for two paid cold coffees on one bill between 2:00 pm and 5:00 pm IST.</span>
                </li>
                <li className="flex gap-[8px]">
                  <span aria-hidden="true" className="text-[var(--accent)] font-bold">·</span>
                  <span>Single use per pass. Saved in your browser with no app or phone number.</span>
                </li>
                <li className="flex gap-[8px]">
                  <span aria-hidden="true" className="text-[var(--accent)] font-bold">·</span>
                  <span>Unused passes expire automatically at 5:00 pm IST.</span>
                </li>
              </ul>

              <div className="border-t border-dashed border-[#BFA98B] pt-[10px] flex items-center justify-between gap-[10px]">
                <button
                  type="button"
                  onClick={handleFlip}
                  aria-expanded={flipped}
                  className="hh-press inline-flex items-center gap-[5px] min-h-[38px] px-[14px] rounded-full bg-[var(--ink)] text-[var(--bg)] text-[13px] font-semibold hover:bg-[var(--accent)] whitespace-nowrap"
                >
                  Back to pass
                </button>
                <Link
                  href="/?view=guest#interactive-demo"
                  onClick={handleSeePassClick}
                  className="text-[13px] font-semibold text-[var(--accent)] hover:underline underline-offset-4 whitespace-nowrap min-h-[38px] inline-flex items-center"
                >
                  See pass →
                </Link>
              </div>
            </div>
          )}
        </div>
      </article>

      {/* Fine-pointer cursor badge only over the pass */}
      {cursorLabel.visible && (
        <span
          aria-hidden="true"
          className="hidden lg:inline-flex pointer-events-none absolute z-20 px-[10px] py-[3px] rounded-full bg-[#1B1410]/90 text-[11px] font-semibold text-[var(--brass)] whitespace-nowrap shadow-sm"
          style={{
            left: `${Math.max(0, Math.min(280, cursorLabel.x))}px`,
            top: `${Math.max(-18, cursorLabel.y)}px`,
          }}
        >
          {cursorLabel.text}
        </span>
      )}
    </div>
  );
}
