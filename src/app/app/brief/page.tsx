import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { generateEditorBrief } from "@/lib/editor-brief";
import { EditorBriefView } from "@/components/editor-brief-view";

export const metadata: Metadata = {
  title: "Editor Brief",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function BriefPage({
  searchParams,
}: {
  searchParams: Promise<{ versionId?: string }>;
}) {
  const { versionId } = await searchParams;
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/app/brief");

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    redirect("/app");
  }

  const outletId = membership.outlet_id as string;
  const outletName = (membership.outlet as unknown as { name: string })?.name ?? "Your Café";

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("status, active_version_id, draft_version_id")
    .eq("outlet_id", outletId)
    .maybeSingle();

  const targetId =
    versionId ||
    (campaign?.active_version_id as string | null) ||
    (campaign?.draft_version_id as string | null);

  if (!targetId) {
    redirect("/app/offer");
  }

  // Strictly operational columns — zero private financial data ever enters this component.
  const { data: version } = await supabase
    .from("campaign_versions")
    .select(
      "id, version_number, state, name, qualifying_purchase, reward_item, guest_terms, period_start_date, period_end_date, start_time_local, end_time_local, active_dates, comparison_dates, approved_at"
    )
    .eq("id", targetId)
    .eq("outlet_id", outletId)
    .maybeSingle();

  if (!version) {
    redirect("/app/offer");
  }

  const brief = generateEditorBrief({
    outletName,
    campaignName: version.name as string,
    campaignStatus: (campaign?.status ?? "draft") as
      | "draft"
      | "approved"
      | "paused"
      | "exhausted"
      | "closed",
    versionNumber: version.version_number as number,
    versionState: version.state as "draft" | "approved" | "superseded",
    approvedAt: (version.approved_at as string | null) ?? null,
    qualifyingPurchase: version.qualifying_purchase as string,
    rewardItem: version.reward_item as string,
    guestTerms: (version.guest_terms as string) ?? "",
    periodStartDate: version.period_start_date as string,
    periodEndDate: version.period_end_date as string,
    startTimeLocal: version.start_time_local as string,
    endTimeLocal: version.end_time_local as string,
    activeDates: (version.active_dates as string[]) ?? [],
    comparisonDates: (version.comparison_dates as string[]) ?? [],
    replacedByNewerVersion:
      campaign?.active_version_id !== null &&
      campaign?.active_version_id !== version.id &&
      version.state === "superseded",
  });

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-12 space-y-6">
      <div className="print:hidden pb-4 border-b border-[var(--border)]">
        <Link
          href="/app/offer"
          className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
        >
          ← Back to return offer
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)] mt-2">
          Four-Reel editor brief
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Copy or print to share with Bhumik and the editing team. Financial inputs are
          never included, and nothing is sent automatically.
        </p>
      </div>

      <EditorBriefView brief={brief} />
    </div>
  );
}
