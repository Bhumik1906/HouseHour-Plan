"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import jsQR from "jsqr";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  X,
} from "lucide-react";
import { formatIstDate, formatWindowRangeIst } from "@/lib/schedule";

interface IssuedInvitation {
  id: string;
  returnDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  qualifyingPurchase: string;
  rewardItem: string;
  expiresAt: string;
  cafeName: string;
}

interface LookupResult {
  outcome: "ready" | "too_early" | "expired" | "wrong_outlet" | "already_used" | "invalid" | "rate_limited";
  message: string;
  pass?: {
    cafeName: string;
    qualifyingPurchase: string;
    rewardItem: string;
    returnDate: string;
    startTimeLocal: string;
    endTimeLocal: string;
  };
}

function makeKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ctr-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Focused, mobile-first staff counter surface.
 * Zero marketing navigation and zero owner financial data.
 */
export function CounterConsole({ outletName }: { outletName: string }) {
  const [mode, setMode] = useState<"home" | "issue" | "scan">("home");

  // Issue state
  const [issuing, setIssuing] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [invitation, setInvitation] = useState<IssuedInvitation | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Scan / Redeem state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemState, setRedeemState] = useState<
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "success"; rewardItem: string; qualifyingPurchase: string }
    | { kind: "error"; message: string; outcome?: string }
  >({ kind: "idle" });
  const redeemKeyRef = useRef<string>(makeKey());

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // Countdown timer for active 90s invitation
  useEffect(() => {
    if (!invitation) return;
    const tick = () => {
      const diff = Math.max(
        0,
        Math.ceil((new Date(invitation.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [invitation]);

  // Always release camera on exit/unmount
  function stopCamera() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function issuePass() {
    setIssueError(null);
    setIssuing(true);
    try {
      const res = await fetch("/api/counter/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: makeKey(), ttlSeconds: 90 }),
      });
      const data = (await res.json()) as {
        invitation?: IssuedInvitation;
        manualCode?: string;
        qrDataUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.invitation) {
        setIssueError(data.error ?? "Could not issue an invitation right now.");
        return;
      }
      setInvitation(data.invitation);
      setManualCode(data.manualCode ?? null);
      setQrDataUrl(data.qrDataUrl ?? null);
      setMode("issue");
    } catch {
      setIssueError("No network connection. Check your signal and try again.");
    } finally {
      setIssuing(false);
    }
  }

  async function cancelInvitation() {
    if (!invitation) return;
    try {
      await fetch("/api/counter/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId: invitation.id }),
      });
    } finally {
      setInvitation(null);
      setQrDataUrl(null);
      setManualCode(null);
      setMode("home");
    }
  }

  async function lookupCode(code: string) {
    const trimmed = code.trim();
    if (!trimmed) return;
    stopCamera();
    setChecking(true);
    setLookup(null);
    setRedeemState({ kind: "idle" });
    setPendingCode(trimmed);
    redeemKeyRef.current = makeKey();

    try {
      const res = await fetch("/api/counter/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = (await res.json()) as LookupResult;
      setLookup(data);
    } catch {
      setLookup({
        outcome: "invalid",
        message: "No network connection. Could not check this pass right now.",
      });
    } finally {
      setChecking(false);
    }
  }

  async function startCamera() {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraError(
        "Camera scanning is unavailable on this browser. Use the manual code entry below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          scanFrame();
        }
      });
    } catch {
      setCameraError(
        "Camera permission was denied or unavailable. Enter the guest’s manual code below."
      );
    }
  }

  function scanFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        if (decoded?.data) {
          lookupCode(decoded.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }

  async function confirmRedemption() {
    if (!pendingCode || redeeming) return;
    setRedeeming(true);
    setRedeemState({ kind: "checking" });
    try {
      const res = await fetch("/api/counter/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: pendingCode,
          idempotencyKey: redeemKeyRef.current,
        }),
      });
      const data = (await res.json()) as {
        outcome?: string;
        error?: string;
        pass?: { rewardItem: string; qualifyingPurchase: string };
      };
      if (!res.ok || data.outcome !== "redeemed" || !data.pass) {
        setRedeemState({
          kind: "error",
          outcome: data.outcome,
          message:
            data.error ??
            "Could not confirm redemption. Do not serve a second reward until verified.",
        });
        return;
      }
      setRedeemState({
        kind: "success",
        rewardItem: data.pass.rewardItem,
        qualifyingPurchase: data.pass.qualifyingPurchase,
      });
      setLookup(null);
    } catch {
      setRedeemState({
        kind: "error",
        message:
          "Checking redemption timed out — no network response. Retry safely with the same code before serving.",
      });
    } finally {
      setRedeeming(false);
    }
  }

  function backToCounter() {
    stopCamera();
    setLookup(null);
    setManualInput("");
    setPendingCode(null);
    setRedeemState({ kind: "idle" });
    setIssueError(null);
    setMode("home");
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Focused counter top bar — zero marketing links, zero owner financials */}
      <header className="border-b border-[var(--border)] bg-[#FBFAF7] px-5 h-16 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            Staff counter
          </p>
          <p className="font-display text-xl leading-tight text-[var(--ink)]">{outletName}</p>
        </div>
        <Link
          href="/app"
          className="hh-press inline-flex items-center gap-1.5 min-h-[40px] px-4 text-xs font-semibold border border-[var(--border-strong)] rounded-full hover:bg-[var(--surface)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Exit
        </Link>
      </header>

      <main className="flex-1 mx-auto w-full max-w-md px-5 py-8 space-y-6">
        {/* HOME: Two clear primary counter decisions */}
        {mode === "home" && (
          <div className="space-y-4">
            <div className="pb-2">
              <h1 className="font-display text-3xl font-normal text-[var(--ink)]">
                Counter desk
              </h1>
              <p className="text-sm text-[var(--ink-muted)] mt-1 leading-relaxed">
                Staff confirmation only — HouseHour does not connect directly to your POS or
                billing machine.
              </p>
            </div>

            {issueError && (
              <div
                role="alert"
                className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-4 rounded-sm flex items-start gap-2.5 text-sm"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{issueError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={issuing}
              onClick={issuePass}
              className="w-full min-h-[88px] p-5 bg-[var(--accent)] text-[var(--hero-cream)] rounded-2xl flex items-center justify-between text-left hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-60"
            >
              <div>
                <p className="font-display text-2xl font-normal">Issue a pass</p>
                <p className="text-xs opacity-90 mt-1">
                  Only after confirming payment in your billing system
                </p>
              </div>
              {issuing ? (
                <Loader2 className="h-6 w-6 animate-spin shrink-0" />
              ) : (
                <QrCode className="h-7 w-7 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("scan");
                setRedeemState({ kind: "idle" });
                setLookup(null);
              }}
              className="w-full min-h-[88px] p-5 border border-[var(--ink)] bg-[var(--surface-raised)] text-[var(--ink)] rounded-2xl flex items-center justify-between text-left hover:bg-[var(--surface)] transition-colors"
            >
              <div>
                <p className="font-display text-2xl font-normal">Check a return pass</p>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  Scan camera QR or enter the guest’s manual code
                </p>
              </div>
              <ScanLine className="h-7 w-7 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* ISSUE: 90s single-use invitation QR + manual fallback */}
        {mode === "issue" && invitation && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl font-normal text-[var(--ink)]">
                Guest scan code
              </h1>
              <span
                className={`text-xs font-semibold tabular-nums px-2.5 py-1 rounded-sm border ${
                  secondsLeft > 15
                    ? "bg-[var(--surface)] border-[var(--border)] text-[var(--ink)]"
                    : "bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]"
                }`}
              >
                {secondsLeft > 0 ? `${secondsLeft}s left` : "Expired"}
              </span>
            </div>

            <div className="border border-[var(--border)] bg-white p-6 rounded-sm text-center space-y-4">
              {qrDataUrl && secondsLeft > 0 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="Single-use return pass claim QR code"
                  className="mx-auto w-56 h-56"
                />
              ) : (
                <div className="h-56 flex items-center justify-center border border-dashed border-[var(--border)] text-sm text-[var(--warn-ink)]">
                  Invitation expired — tap Reissue below.
                </div>
              )}

              <div className="pt-3 border-t border-[var(--border)]">
                <p className="text-xs text-[var(--ink-muted)]">Manual fallback code</p>
                <p className="font-mono text-2xl font-bold tracking-widest text-[var(--ink)] mt-1 select-all">
                  {manualCode}
                </p>
              </div>
            </div>

            <div className="text-xs text-[var(--ink-muted)] space-y-1 border-l-2 border-[var(--accent)] pl-3">
              <p>
                <strong className="text-[var(--ink)]">Next return date:</strong>{" "}
                {formatIstDate(invitation.returnDate)}
              </p>
              <p>{formatWindowRangeIst(invitation.startTimeLocal, invitation.endTimeLocal)}</p>
              <p>
                Showing this code does not reserve budget until the guest taps “Save my pass”.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                disabled={issuing}
                onClick={issuePass}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Reissue
              </button>
              <button
                type="button"
                onClick={cancelInvitation}
                className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 border border-[var(--border-strong)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* SCAN & REDEEM */}
        {mode === "scan" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl font-normal text-[var(--ink)]">
                Verify return pass
              </h1>
              <button
                type="button"
                onClick={backToCounter}
                className="text-xs font-semibold text-[var(--accent)] underline underline-offset-4 min-h-[40px]"
              >
                Back to counter
              </button>
            </div>

            {redeemState.kind === "success" && (
              <div
                role="status"
                className="border border-[var(--accent)] bg-[var(--surface)] p-6 rounded-sm text-center space-y-3"
              >
                <CheckCircle2 className="h-10 w-10 text-[var(--accent)] mx-auto" aria-hidden="true" />
                <h2 className="font-display text-2xl text-[var(--ink)]">
                  Redeemed · Serve {redeemState.rewardItem}
                </h2>
                <p className="text-sm text-[var(--ink)]">
                  Qualifying order confirmed: <strong>{redeemState.qualifyingPurchase}</strong>.
                </p>
                <button
                  type="button"
                  onClick={backToCounter}
                  className="inline-flex w-full items-center justify-center min-h-[56px] px-5 bg-[var(--accent)] text-[var(--hero-cream)] text-sm font-semibold rounded-full mt-2"
                >
                  Next customer
                </button>
              </div>
            )}

            {redeemState.kind === "checking" && (
              <div
                role="status"
                className="border border-[var(--border)] bg-[var(--surface-raised)] p-6 rounded-sm text-center space-y-2"
              >
                <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--accent)]" />
                <p className="text-sm font-semibold text-[var(--ink)]">Checking redemption…</p>
              </div>
            )}

            {redeemState.kind === "error" && (
              <div
                role="alert"
                className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-4 rounded-sm space-y-3 text-sm"
              >
                <p className="font-semibold">{redeemState.message}</p>
                <button
                  type="button"
                  onClick={backToCounter}
                  className="inline-flex items-center justify-center min-h-[42px] px-4 border border-[var(--danger-ink)] text-xs font-semibold rounded-sm"
                >
                  Back to counter
                </button>
              </div>
            )}

            {redeemState.kind === "idle" && !lookup && (
              <>
                <div className="border border-[var(--border-strong)]/80 bg-[#FBFAF7] p-5 rounded-[20px] space-y-3 shadow-[0_14px_30px_-24px_rgba(37,39,34,0.2)]">
                  {cameraActive ? (
                    <div className="space-y-2">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className="w-full rounded-sm bg-black aspect-square object-cover"
                      />
                      <canvas ref={canvasRef} className="hidden" />
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="w-full min-h-[42px] border border-[var(--border-strong)] text-xs font-semibold rounded-sm"
                      >
                        Stop camera
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="hh-press w-full min-h-[54px] bg-[#252722] text-[#FBFAF7] text-sm font-semibold rounded-full inline-flex items-center justify-center gap-2 hover:bg-[#3B3028]"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Start rear camera scan
                    </button>
                  )}
                  {cameraError && (
                    <p className="text-xs text-[var(--warn-ink)] leading-relaxed">{cameraError}</p>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    lookupCode(manualInput);
                  }}
                  className="border border-[var(--border-strong)]/80 bg-[#FBFAF7] p-5 rounded-[20px] space-y-3 shadow-[0_14px_30px_-24px_rgba(37,39,34,0.2)]"
                >
                  <label htmlFor="manual-redeem" className="block text-sm font-semibold">
                    Or enter manual pass code
                  </label>
                  <input
                    id="manual-redeem"
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="e.g. RD-K7M-4PX"
                    autoCapitalize="characters"
                    autoComplete="off"
                    className="w-full min-h-[48px] px-4 border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-base rounded-xl focus:border-[#252722] focus:bg-[#FBFAF7]"
                  />
                  <button
                    type="submit"
                    disabled={checking || manualInput.trim().length < 4}
                    className="hh-press w-full min-h-[48px] bg-[#3B3028] text-[#FBFAF7] text-sm font-semibold rounded-full disabled:opacity-50"
                  >
                    {checking ? "Checking code…" : "Check pass"}
                  </button>
                </form>
              </>
            )}

            {/* Review screen before confirming redemption */}
            {lookup && redeemState.kind === "idle" && (
              <div className="border border-[var(--border-strong)] bg-[#FBFAF7] p-6 rounded-[22px] space-y-4 shadow-[0_18px_36px_-22px_rgba(37,39,34,0.22)]">
                <p
                  className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 inline-block rounded-sm ${
                    lookup.outcome === "ready"
                      ? "bg-[var(--surface)] text-[var(--accent)]"
                      : "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                  }`}
                >
                  {lookup.outcome.replace("_", " ")}
                </p>
                <p className="text-sm font-medium text-[var(--ink)]">{lookup.message}</p>

                {lookup.pass && (
                  <dl className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-sm">
                    <div className="py-2.5 flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Qualifying order</dt>
                      <dd className="font-semibold text-right">{lookup.pass.qualifyingPurchase}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Reward to serve</dt>
                      <dd className="font-semibold text-right text-[var(--accent)]">
                        {lookup.pass.rewardItem}
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Valid window</dt>
                      <dd className="text-xs font-medium text-right tabular-nums">
                        {lookup.pass.returnDate} · {lookup.pass.startTimeLocal}–
                        {lookup.pass.endTimeLocal} IST
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="flex gap-3">
                  {lookup.outcome === "ready" && (
                    <button
                      type="button"
                      disabled={redeeming}
                      onClick={confirmRedemption}
                      className="flex-1 min-h-[56px] bg-[var(--accent)] text-[var(--hero-cream)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)]"
                    >
                      Confirm redemption
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={backToCounter}
                    className="min-h-[48px] px-4 border border-[var(--border-strong)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
