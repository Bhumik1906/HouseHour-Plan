"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { formatIstDate, formatWindowRangeIst } from "@/lib/schedule";
import { BrandLogo } from "@/components/brand-logo";

interface ClaimClientProps {
  token: string;
  cafeName: string;
  versionId: string;
  returnDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  qualifyingPurchase: string;
  rewardItem: string;
}

function makeKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `claim-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Explicit guest confirmation screen ("Save my pass").
 * Viewing / refreshing / prefetching /claim/[token] NEVER consumes the invitation.
 */
export function ClaimInvitationCard(props: ClaimClientProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedPassId, setSavedPassId] = useState<string | null>(null);

  async function saveMyPass() {
    if (saving) return;
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/pass/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: props.token,
          confirmedVersionId: props.versionId,
          confirmedReturnDate: props.returnDate,
          idempotencyKey: makeKey(),
        }),
      });
      const data = (await res.json()) as {
        pass?: {
          id: string;
          cafeName: string;
          qualifyingPurchase: string;
          rewardItem: string;
          returnDate: string;
          startTimeLocal: string;
          endTimeLocal: string;
        };
        guestAccessToken?: string;
        redeemQrPayload?: string;
        manualRedeemCode?: string;
        error?: string;
      };

      if (!res.ok || !data.pass || !data.guestAccessToken) {
        setError(data.error ?? "Could not save your pass right now.");
        return;
      }

      // Persist separate credentials ONLY in this guest's browser storage.
      localStorage.setItem(
        `househour_pass_${data.pass.id}`,
        JSON.stringify({
          guestAccessToken: data.guestAccessToken,
          redeemQrPayload: data.redeemQrPayload,
          manualRedeemCode: data.manualRedeemCode,
          snapshot: data.pass,
        })
      );

      setSavedPassId(data.pass.id);
      router.push(`/pass/${data.pass.id}`);
    } catch {
      setError("Network error interrupted saving your pass. Please retry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] px-5 py-10 flex items-center justify-center">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo tone="dark" className="text-[20px] mx-auto" decorative />
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
            Return pass invitation
          </p>
          <h1 className="font-display text-3xl font-normal text-[var(--ink)]">
            {props.cafeName}
          </h1>
        </div>

        {/* Warm printed ticket preview */}
        <div className="hh-paper-card text-[var(--ink)] rounded-[28px] overflow-hidden border border-[var(--border-strong)] shadow-[0_26px_54px_-24px_rgba(37,39,34,0.26)]">
          <div className="p-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Valid on your next visit
            </p>
            <h2 className="font-display text-3xl font-normal leading-tight text-[var(--ink)]">
              {props.rewardItem}
            </h2>
            <p className="text-sm text-[var(--ink-muted)]">
              with <strong className="text-[var(--ink)]">{props.qualifyingPurchase}</strong>
            </p>
          </div>

          <div
            className="border-t border-dashed border-[#BFA98B] ticket-notch-left ticket-notch-right"
            style={{ "--notch-bg": "var(--bg)" } as React.CSSProperties}
          />

          <div className="p-6 space-y-1 text-sm tabular-nums">
            <p className="font-semibold text-[var(--ink)]">{formatIstDate(props.returnDate)}</p>
            <p className="text-xs text-[var(--ink-muted)]">
              {formatWindowRangeIst(props.startTimeLocal, props.endTimeLocal)} · IST
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-4 rounded-xl flex items-start gap-2.5 text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {savedPassId ? (
          <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[var(--jade)]">
            <CheckCircle2 className="h-5 w-5" />
            Opening your saved pass…
          </div>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={saveMyPass}
            className="hh-press w-full min-h-[56px] bg-[var(--accent)] text-[var(--bg)] text-base font-semibold rounded-full hover:bg-[var(--accent-hover)] inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving pass…" : "Save my pass"}
          </button>
        )}

        <p className="text-xs text-center text-[var(--ink-muted)] leading-relaxed">
          Free to save. No app download, phone number, account or marketing consent required.
          Your pass is saved in this browser.
        </p>
      </div>
    </div>
  );
}
