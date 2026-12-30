import { NextResponse, type NextRequest } from "next/server";
import { generateEditorBrief } from "@/lib/editor-brief";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Storage not configured." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    return NextResponse.json(
      { error: "Only the outlet owner can generate the editor brief." },
      { status: 403 }
    );
  }

  const outletId = membership.outlet_id as string;
  const outletName = (membership.outlet as unknown as { name: string })?.name ?? "Your Café";
  const requestedVersionId = new URL(request.url).searchParams.get("versionId");

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("status, active_version_id, draft_version_id")
    .eq("outlet_id", outletId)
    .maybeSingle();

  if (!campaign) {
    return NextResponse.json({ error: "No offer found yet." }, { status: 404 });
  }

  const targetId =
    requestedVersionId ||
    (campaign.active_version_id as string | null) ||
    (campaign.draft_version_id as string | null);

  if (!targetId) {
    return NextResponse.json({ error: "No offer version available." }, { status: 404 });
  }

  // Strictly select operational non-financial columns only.
  const { data: version } = await supabase
    .from("campaign_versions")
    .select(
      "id, version_number, state, name, qualifying_purchase, reward_item, guest_terms, period_start_date, period_end_date, start_time_local, end_time_local, active_dates, comparison_dates, approved_at"
    )
    .eq("id", targetId)
    .eq("outlet_id", outletId)
    .maybeSingle();

  if (!version) {
    return NextResponse.json({ error: "Version not found." }, { status: 404 });
  }

  const brief = generateEditorBrief({
    outletName,
    campaignName: version.name as string,
    campaignStatus: campaign.status as "draft" | "approved" | "paused" | "exhausted" | "closed",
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
      campaign.active_version_id !== null && campaign.active_version_id !== version.id && version.state === "superseded",
  });

  return NextResponse.json({ brief });
}
