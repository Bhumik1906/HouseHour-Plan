"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CalendarPlus, CheckCircle2, QrCode, X } from "lucide-react";
import { buildReturnPassIcs } from "@/lib/ics";
import { formatIstDate, formatWindowRangeIst } from "@/lib/schedule";
import { BrandLogo } from "@/components/brand-logo";

interface StoredPassPayload {
  guestAccessToken: string;
  redeemQrPayload: string;
  manualRedeemCode: string;
  snapshot: {
    id: string;
    cafeName: string;
    qualifyingPurchase: string;
    rewardItem: string;
    returnDate: string;
    startTimeLocal: string;
    endTimeLocal: string;
  };
}

export function GuestPassTicket({ passId }: { passId: string }) {
  const [stored, setStored] = useState<StoredPassPayload | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [statusLabel, setStatusLabel] = useState("Saved pass");
  const [statusCode, setStatusCode] = useState<string>("opens_later");
  const [showQr, setShowQr] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const raw = localStorage.getItem(`househour_pass_${passId}`);

    queueMicrotask(() => {
      if (!active) return;
      if (!raw) {
        setLoaded(true);
        return;
      }
      try {
        const parsed = JSON.parse(raw) as StoredPassPayload;
        setStored(parsed);
        setLoaded(true);

        // Refresh authoritative server status using durable guest token (never redeem token).
        fetch("/api/pass/me", {
          headers: { "x-guest-token": parsed.guestAccessToken },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (active && data?.pass?.statusLabel) {
              setStatusLabel(data.pass.statusLabel);
              setStatusCode(data.pass.status);
            }
          })
          .catch(() => {});
      } catch {
        setLoaded(true);
      }
    });

    return () => {
      active = false;
    };
  }, [passId]);

  const isClosed = statusCode === "used" || statusCode === "expired";

  async function toggleQr() {
    if (!stored || isClosed) return;
    if (!showQr && !qrUrl) {
      const url = await QRCode.toDataURL(stored.redeemQrPayload, {
        margin: 4,
        width: 300,
        errorCorrectionLevel: "M",
        color: { dark: "#211B17", light: "#FFFFFF" },
      });
      setQrUrl(url);
    }
    setShowQr((v) => !v);
  }

  function downloadReminder() {
    if (!stored) return;
    const ics = buildReturnPassIcs(stored.snapshot);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `househour-return-${stored.snapshot.returnDate}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-5">
        <p className="text-sm text-[var(--ink-muted)]">Loading your saved pass…</p>
      </div>
    );
  }

  if (!stored) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-5">
        <div className="max-w-sm text-center space-y-3">
          <BrandLogo tone="dark" className="text-[20px] mx-auto mb-2" />
          <h1 className="font-display text-3xl text-[var(--ink)]">Pass not found here</h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Passes are stored directly in the browser where you saved them. If you switched
            devices or cleared browser data, this browser can no longer open that pass.
          </p>
        </div>
      </div>
    );
  }

  const p = stored.snapshot;

  return (
    <div className="min-h-screen bg-[var(--bg)] px-5 py-10 flex items-center justify-center">
      <div className="w-full max-w-sm space-y-5">
        {/* Warm printed return pass ticket — zero owner links or accounting text */}
        <article className="hh-paper-card text-[var(--ink)] rounded-[28px] overflow-hidden border border-[var(--border-strong)] shadow-[0_26px_54px_-24px_rgba(37,39,34,0.28)]">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <BrandLogo tone="dark" className="text-[18px] opacity-95" decorative />
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  statusCode === "valid_now"
                    ? "bg-[var(--jade-soft)] text-[var(--jade)]"
                    : statusCode === "used"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : statusCode === "expired"
                        ? "bg-[var(--warn-bg)] text-[var(--warn-ink)] border border-[var(--warn-border)]"
                        : "bg-[var(--surface)] text-[var(--ink-muted)]"
                }`}
              >
                {statusLabel}
              </span>
            </div>

            <div>
              <p className="text-sm font-medium text-[var(--accent)]">{p.cafeName}</p>
              <h1 className="font-display text-3xl font-normal leading-tight text-[var(--ink)] mt-1">
                {p.rewardItem}
              </h1>
              <p className="text-sm text-[var(--ink-muted)] mt-1">
                with <strong className="text-[var(--ink)]">{p.qualifyingPurchase}</strong>
              </p>
            </div>
          </div>

          {/* Perforation divider */}
          <div
            className="border-t border-dashed border-[#BFA98B] ticket-notch-left ticket-notch-right"
            style={{ "--notch-bg": "var(--bg)" } as React.CSSProperties}
          />

          <div className="p-6 space-y-5">
            <div className="space-y-1 text-sm tabular-nums">
              <p className="font-semibold text-[var(--ink)]">{formatIstDate(p.returnDate)}</p>
              <p className="text-xs text-[var(--ink-muted)]">
                {formatWindowRangeIst(p.startTimeLocal, p.endTimeLocal)} · IST
              </p>
            </div>

            {statusCode === "used" ? (
              <div className="rounded-xl bg-[#EFE8DA] border border-[#C9B99F] p-5 text-center space-y-1.5">
                <CheckCircle2 className="h-6 w-6 text-[var(--jade)] mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[var(--ink)]">Used receipt</p>
                <p className="text-xs text-[var(--ink-muted)]">
                  This pass has already been redeemed once.
                </p>
              </div>
            ) : statusCode === "expired" ? (
              <div className="rounded-xl bg-[#EFE8DA] border border-[var(--warn-border)] p-5 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[var(--warn-ink)]">Window closed</p>
                <p className="text-xs text-[var(--ink-muted)]">
                  This return window has ended and this pass can no longer be redeemed.
                </p>
              </div>
            ) : showQr ? (
              <div className="bg-white border border-[#D8CDBC] rounded-xl p-5 text-center space-y-3">
                {qrUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt="Return pass redemption QR code"
                    className="mx-auto w-48 h-48"
                  />
                )}
                <p className="text-xs text-[var(--ink-muted)]">Manual backup code</p>
                <p className="font-mono text-lg font-bold tracking-widest text-[var(--ink)] select-all">
                  {stored.manualRedeemCode}
                </p>
                <button
                  type="button"
                  onClick={toggleQr}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] underline underline-offset-4 min-h-[36px]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Hide QR code
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={toggleQr}
                className="hh-press w-full min-h-[54px] bg-[var(--ink)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent)] inline-flex items-center justify-center gap-2"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Show my QR code
              </button>
            )}
          </div>
        </article>

        {!isClosed && (
          <button
            type="button"
            onClick={downloadReminder}
            className="hh-press w-full min-h-[48px] border border-[var(--ink)] text-[var(--ink)] text-sm font-semibold rounded-full hover:bg-[var(--surface)] inline-flex items-center justify-center gap-2"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Add calendar reminder (.ics)
          </button>
        )}

        <p className="text-xs text-center text-[var(--ink-muted)] leading-relaxed">
          Saved on this browser without an account or phone number. Clearing browser data
          removes access here. Calendar reminders contain no pass codes or private links.
        </p>
      </div>
    </div>
  );
}
