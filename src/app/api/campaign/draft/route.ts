import { NextResponse, type NextRequest } from "next/server";
import {
  campaignDraftPayloadSchema,
  parseAndComputeDraftFinancials,
  validateScheduleForDraft,
} from "@/lib/campaign-validation";
import { PACKAGE_FEES_PAISE } from "@/lib/finance";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function PUT(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Storage not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    return NextResponse.json(
      { error: "Only the outlet owner can edit offer drafts." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = campaignDraftPayloadSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "form");
      if (!fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return NextResponse.json(
      { error: "Please fix the highlighted offer fields.", fieldErrors },
      { status: 400 }
    );
  }

  const outletId = membership.outlet_id as string;
  const serverNow = new Date();

  // Check existing active dates so historical dates are never rejected as newly chosen.
  const { data: activePeriod } = await supabase
    .from("funding_periods")
    .select("spent_paise, reserved_paise")
    .eq("outlet_id", outletId)
    .order("start_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: activeVersion } = await supabase
    .from("campaign_versions")
    .select("active_dates")
    .eq("outlet_id", outletId)
    .eq("state", "approved")
    .limit(1)
    .maybeSingle();

  const scheduleCheck = validateScheduleForDraft(
    parsed.data,
    serverNow,
    Array.isArray(activeVersion?.active_dates)
      ? (activeVersion.active_dates as string[])
      : [],
    false // allow incomplete/draft schedules while still rejecting invalid/reversed/conflicting dates
  );

  if (!scheduleCheck.ok) {
    return NextResponse.json(
      { error: scheduleCheck.errors[0] ?? "Invalid schedule.", scheduleErrors: scheduleCheck.errors },
      { status: 400 }
    );
  }

  const financials = parseAndComputeDraftFinancials(parsed.data, {
    strictForApproval: false,
    spentRewardPaise: Number(activePeriod?.spent_paise ?? 0),
    reservedRewardPaise: Number(activePeriod?.reserved_paise ?? 0),
  });

  if (Object.keys(financials.fieldErrors).length > 0) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted financial fields.",
        fieldErrors: financials.fieldErrors,
      },
      { status: 400 }
    );
  }

  const rpcPayload = {
    name: parsed.data.name,
    qualifyingPurchase: parsed.data.qualifyingPurchase,
    rewardItem: parsed.data.rewardItem,
    guestTerms: parsed.data.guestTerms,
    periodStartDate: parsed.data.periodStartDate,
    periodEndDate: parsed.data.periodEndDate,
    weekday: parsed.data.weekday,
    startTimeLocal: parsed.data.startTimeLocal,
    endTimeLocal: parsed.data.endTimeLocal,
    activeDates: parsed.data.activeDates,
    comparisonDates: parsed.data.comparisonDates,
    selectedPackage: parsed.data.selectedPackage,
    packageFeePaise: String(PACKAGE_FEES_PAISE[parsed.data.selectedPackage]),
    rewardCostPaise: financials.rewardCostPaise === null ? "" : String(financials.rewardCostPaise),
    budgetCapPaise: financials.budgetCapPaise === null ? "" : String(financials.budgetCapPaise),
    expectedRedemptions:
      financials.expectedRedemptions === null ? "" : String(financials.expectedRedemptions),
    contributionPaise:
      financials.contributionPaise === null ? "" : String(financials.contributionPaise),
    staffExpensePaise:
      financials.staffExpensePaise === null ? "" : String(financials.staffExpensePaise),
    extraExpensePaise:
      financials.extraExpensePaise === null ? "" : String(financials.extraExpensePaise),
    replacedEditingSpendPaise:
      financials.replacedEditingSpendPaise === null
        ? ""
        : String(financials.replacedEditingSpendPaise),
    projectedRewardCostPaise: financials.computed
      ? String(financials.computed.projectedRewardCostPaise)
      : "",
    projectedTotalPaise: financials.computed
      ? String(financials.computed.projectedTotalPaise)
      : "",
    additionalOrdersNeeded: financials.computed
      ? String(financials.computed.additionalOrdersNeeded)
      : "",
    economicWarningAcknowledged: parsed.data.economicWarningAcknowledged,
  };

  const { data: savedDraft, error } = await supabase.rpc("save_campaign_draft", {
    p_outlet_id: outletId,
    p_expected_revision: parsed.data.expectedRevision ?? null,
    p_payload: rpcPayload,
  });

  if (error) {
    if (error.code === "40001") {
      return NextResponse.json(
        {
          error:
            "This draft was updated in another tab or session. Refresh the page before saving so you don’t overwrite newer changes.",
          code: "stale_draft_revision",
        },
        { status: 409 }
      );
    }
    if (error.code === "42501") {
      return NextResponse.json({ error: "Owner permission required." }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Could not save draft right now. Your inputs are preserved — please retry." },
      { status: 500 }
    );
  }

  return NextResponse.json({ draft: savedDraft, computed: financials.computed });
}
