"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

export const INTRO_STORAGE_KEY = "hh_intro_seen_v6";
export const INTRO_REPLAY_EVENT = "hh:replay-intro";
const HOLD_MS = 1650;
const EXIT_MS = 520;
const HARD_CAP_MS = 4000;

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
 * Mandatory first-launch full-viewport HouseHour 3D opening screen.
 *
 * - Renders synchronously on frame 0 for fresh visits on `/` (zero homepage flash!).
 * - Pure CSS + inline `<head>` script immediately hides it before first paint on
 *   return visits, deep links, and `prefers-reduced-motion` (zero loader flash!).
 * - Upgrades its centerpiece with a live Three.js sculptural 2–5 pm ring + orbiting
 *   marker while the page settles smoothly behind it.
 */
export function OpeningIntro() {
  // Start in "show" so SSR & frame 0 visibly paint the full-viewport curtain on fresh loads.
  const [phase, setPhase] = useState<IntroPhase>("show");
  const [progress, setProgress] = useState(0);
  const [webglReady, setWebglReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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

  // Trigger lifecycle cleanly once hydrated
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

  // Mount live Three.js 3D sculptural dial ring inside the opening curtain
  useEffect(() => {
    if (phase === "hidden" || !canvasRef.current) return;
    if (document.documentElement.getAttribute("data-hh-intro-skip") === "1") return;
    let disposed = false;
    let loopId = 0;
    let cleanup: (() => void) | null = null;

    const mount3D = async () => {
      try {
        const THREE = await import("three");
        if (disposed || !canvasRef.current) return;

        const renderer = new THREE.WebGLRenderer({
          canvas: canvasRef.current,
          alpha: true,
          antialias: true,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(220, 220, false);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
        camera.position.set(0, 0, 4.9);

        scene.add(new THREE.AmbientLight(0xf4f1ea, 0.85));
        const key = new THREE.DirectionalLight(0xfff1dc, 2.4);
        key.position.set(3, 4, 4);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xa87153, 1.5);
        rim.position.set(-3, -2, 2);
        scene.add(rim);

        const group = new THREE.Group();
        scene.add(group);

        const ringGeo = new THREE.TorusGeometry(1.12, 0.036, 20, 80);
        const ringMat = new THREE.MeshStandardMaterial({
          color: 0xe9e4da,
          roughness: 0.28,
          metalness: 0.72,
        });
        group.add(new THREE.Mesh(ringGeo, ringMat));

        const arcGeo = new THREE.TorusGeometry(1.12, 0.072, 20, 48, Math.PI * 0.56);
        const arcMat = new THREE.MeshStandardMaterial({
          color: 0xc78968,
          roughness: 0.25,
          metalness: 0.45,
          emissive: 0x3b2214,
          emissiveIntensity: 0.4,
        });
        const arc = new THREE.Mesh(arcGeo, arcMat);
        arc.rotation.z = -Math.PI * 0.35;
        group.add(arc);

        const discGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.07, 48);
        const discMat = new THREE.MeshPhysicalMaterial({
          color: 0xf4f1ea,
          roughness: 0.22,
          metalness: 0.06,
          transmission: 0.35,
          transparent: true,
          opacity: 0.22,
          clearcoat: 1,
        });
        const disc = new THREE.Mesh(discGeo, discMat);
        disc.rotation.x = Math.PI / 2;
        group.add(disc);

        const orbGeo = new THREE.SphereGeometry(0.09, 24, 24);
        const orbMat = new THREE.MeshStandardMaterial({
          color: 0xaab497,
          roughness: 0.3,
          metalness: 0.3,
        });
        const orb = new THREE.Mesh(orbGeo, orbMat);
        group.add(orb);

        const t0 = performance.now();
        const render = (now: number) => {
          if (disposed) return;
          loopId = requestAnimationFrame(render);
          const t = (now - t0) / 1000;
          group.rotation.y = Math.sin(t * 1.45) * 0.48;
          group.rotation.x = Math.cos(t * 1.1) * 0.28;
          arc.rotation.z = -Math.PI * 0.35 - t * 1.65;
          orb.position.set(Math.cos(t * 2.2) * 1.12, Math.sin(t * 2.2) * 1.12, 0.14);
          renderer.render(scene, camera);
        };
        loopId = requestAnimationFrame(render);
        setWebglReady(true);

        cleanup = () => {
          renderer.dispose();
          ringGeo.dispose();
          ringMat.dispose();
          arcGeo.dispose();
          arcMat.dispose();
          discGeo.dispose();
          discMat.dispose();
          orbGeo.dispose();
          orbMat.dispose();
        };
      } catch {
        // Sculptural SVG dial stays visible cleanly if WebGL is unavailable
      }
    };

    void mount3D();
    return () => {
      disposed = true;
      if (loopId) cancelAnimationFrame(loopId);
      cleanup?.();
    };
  }, [phase]);

  // Allow visitor to skip anytime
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

  // Replay hook from footer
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
      {/* Full-viewport studio charcoal curtain with smooth upward lift */}
      <div
        className="absolute inset-0 bg-[#1C1D1A] transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: isExit ? "translate3d(0, -100%, 0)" : "translate3d(0, 0, 0)",
          backgroundImage:
            "radial-gradient(ellipse 65% 55% at 50% 42%, rgba(168,113,83,0.22) 0%, transparent 72%)",
        }}
      />

      {/* Centered sculptural 3D dial + animated wordmark + progress hairline */}
      <div
        className="relative z-10 flex flex-col items-center gap-[20px] transition-all duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          opacity: isExit ? 0 : 1,
          transform: isExit ? "translate3d(0, -28px, 0) scale(0.95)" : "translate3d(0, 0, 0)",
        }}
      >
        <div className="relative w-[184px] h-[184px] sm:w-[220px] sm:h-[220px] flex items-center justify-center">
          {/* Instant SSR frame-0 sculptural dial SVG */}
          <svg
            viewBox="0 0 180 180"
            className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
              webglReady ? "opacity-0" : "opacity-100"
            }`}
          >
            <circle
              cx="90"
              cy="90"
              r="72"
              fill="none"
              stroke="rgba(244,241,234,0.18)"
              strokeWidth="1.5"
              strokeDasharray="3 6"
            />
            <circle
              cx="90"
              cy="90"
              r="60"
              fill="rgba(244,241,234,0.06)"
              stroke="rgba(244,241,234,0.34)"
              strokeWidth="2.5"
            />
            <path
              d="M 142 60 A 60 60 0 0 1 120 142"
              fill="none"
              stroke="#C78968"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <text
              x="90"
              y="95"
              textAnchor="middle"
              fill="#F4F1EA"
              fontSize="13"
              fontWeight="600"
              letterSpacing="2"
              fontFamily="ui-monospace, monospace"
            >
              2–5 PM
            </text>
          </svg>

          {/* Live Three.js 3D sculptural dial */}
          <canvas
            ref={canvasRef}
            width={220}
            height={220}
            className={`relative z-10 w-full h-full block transition-opacity duration-300 ${
              webglReady ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>

        <BrandLogo
          tone="light"
          decorative
          className="text-[38px] sm:text-[48px] hh-intro-wordmark"
        />

        <div className="w-[196px] space-y-[8px]">
          <div className="w-full h-[2px] bg-[#F4F1EA]/16 overflow-hidden rounded-full">
            <div
              className="h-full bg-[#C78968] transition-[width] duration-75 ease-linear"
              style={{ width: `${Math.max(6, progress)}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#F4F1EA]/68 tabular-nums">
            <span>See you Wednesday</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
