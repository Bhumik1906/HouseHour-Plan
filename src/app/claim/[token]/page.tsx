import type { Metadata } from "next";
import Link from "next/link";
import { hashSecret, hashToken, normalizeManualCode } from "@/lib/passes";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { ClaimInvitationCard } from "@/components/claim-invitation-card";

export const metadata: Metadata = {
  title: "Save Return Pass",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ClaimPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = createServiceRoleSupabaseClient();

  if (!admin) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-5">
        <div className="max-w-sm text-center space-y-3">
          <h1 className="font-display text-2xl text-[var(--ink)]">Service unavailable</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Return pass storage is not connected in this environment yet.
          </p>
          <Link href="/demo" className="text-sm font-semibold text-[var(--accent)] underline">
            Try the fictional Wednesday demo
          </Link>
        </div>
      </div>
    );
  }

  const raw = decodeURIComponent(token).trim();
  const isManual = /^[A-Z0-9-]{4,14}$/i.test(raw);
  const claimHash = isManual ? hashSecret(normalizeManualCode(raw)) : hashToken(raw);

  // Read-only lookup: NEVER consumes or reserves budget on GET/prefetch/crawler visit.
  const { data: inv } = await admin
    .from("pass_invitations")
    .select(
      "id, status, expires_at, campaign_version_id, return_date, start_time_local, end_time_local, qualifying_purchase, reward_item, outlet:outlets(name)"
    )
    .or(`claim_token_hash.eq.${claimHash},manual_code_hash.eq.${claimHash}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!inv) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-5">
        <div className="max-w-sm text-center space-y-3">
          <h1 className="font-display text-3xl text-[var(--ink)]">Invitation not found</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Check your link or ask counter staff to issue a fresh pass code.
          </p>
        </div>
      </div>
    );
  }

  const serverNowMs = new Date().getTime();
  const isExpired =
    inv.status !== "active" || new Date(inv.expires_at as string).getTime() <= serverNowMs;

  if (isExpired) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-5">
        <div className="max-w-sm text-center space-y-3">
          <h1 className="font-display text-3xl text-[var(--ink)]">
            {inv.status === "claimed" ? "Already saved" : "Invitation expired"}
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            {inv.status === "claimed"
              ? "This single-use invitation has already been claimed. Open your saved pass in the browser where you claimed it."
              : "This 90-second invitation is no longer active. Please ask counter staff to show a fresh code."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ClaimInvitationCard
      token={raw}
      cafeName={(inv.outlet as unknown as { name: string })?.name ?? "Independent Café"}
      versionId={inv.campaign_version_id as string}
      returnDate={inv.return_date as string}
      startTimeLocal={inv.start_time_local as string}
      endTimeLocal={inv.end_time_local as string}
      qualifyingPurchase={inv.qualifying_purchase as string}
      rewardItem={inv.reward_item as string}
    />
  );
}
