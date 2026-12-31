"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CalendarPlus, QrCode, X } from "lucide-react";
import { buildReturnPassIcs } from "@/lib/ics";
import { formatIstDate, formatWindowRangeIst } from "@/lib/schedule";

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

  async function toggleQr() {
    if (!stored) return;
    if (!showQr && !qrUrl) {
      const url = await QRCode.toDataURL(stored.redeemQrPayload, {
        margin: 4,
        width: 300,
        errorCorrectionLevel: "M",
        color: { dark: "#16372B", light: "#FFFFFF" },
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
      <div className="w-full max-w-sm space-y-6">
        {/* Deep-jade perforated guest ticket */}
        <article className="bg-[var(--hero-mid)] text-[var(--hero-cream)] rounded-3xl overflow-hidden border border-[var(--hero-rule)] shadow-sm">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-[var(--gold)]">{p.cafeName}</p>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  statusCode === "valid_now"
                    ? "bg-[var(--gold-cta)] text-[var(--hero-deep)]"
                    : statusCode === "used" || statusCode === "expired"
                      ? "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                      : "bg-white/15 text-[var(--hero-cream)]"
                }`}
              >
                {statusLabel}
              </span>
            </div>

            <div>
              <h1 className="font-display text-3xl font-normal leading-tight text-[var(--hero-cream)]">{p.rewardItem}</h1>
              <p className="text-sm text-[var(--hero-muted)] mt-1">
                with <strong className="text-[var(--hero-cream)]">{p.qualifyingPurchase}</strong>
              </p>
            </div>
          </div>

          {/* Perforation divider */}
          <div className="border-t border-dashed border-[var(--gold)]/35 ticket-notch-left ticket-notch-right" />

          <div className="p-6 space-y-5">
            <div className="space-y-1 text-sm tabular-nums">
              <p className="font-semibold text-[var(--hero-cream)]">{formatIstDate(p.returnDate)}</p>
              <p className="text-xs text-[var(--hero-muted)]">
                {formatWindowRangeIst(p.startTimeLocal, p.endTimeLocal)}
              </p>
            </div>

            {showQr ? (
              <div className="bg-white rounded-xl p-5 text-center space-y-3">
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
                className="w-full min-h-[52px] bg-[var(--gold-cta)] text-[var(--hero-deep)] text-sm font-semibold rounded-full hover:bg-[var(--gold-cta-hover)] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Show my QR code
              </button>
            )}
          </div>
        </article>

        <button
          type="button"
          onClick={downloadReminder}
          className="w-full min-h-[48px] border border-[var(--ink)] text-[var(--ink)] text-sm font-semibold rounded-sm hover:bg-[var(--surface)] inline-flex items-center justify-center gap-2"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Add calendar reminder (.ics)
        </button>

        <p className="text-xs text-center text-[var(--ink-muted)] leading-relaxed">
          Saved on this browser without an account or phone number. Clearing your browser data
          removes access here. Calendar reminders contain no pass codes or private links.
        </p>
      </div>
    </div>
  );
}
