import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { parseAndComputeDraftFinancials, validateScheduleForDraft } from "@/lib/campaign-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { PlanSlug } from "@/lib/pricing";

const approveSchema = z.object({
  expectedRevision: z.number().int().positive(),
  idempotencyKey: z.string().trim().min(8).max(128),
  economicWarningAcknowledged: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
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
    .select("role, outlet_id, outlet:outlets(entitled_plan)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    return NextResponse.json(
      { error: "Only the outlet owner can approve offer terms." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = approveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Missing approval revision or submission key. Refresh and retry." },
      { status: 400 }
    );
  }

  const outletId = membership.outlet_id as string;
  const entitledPlan = (membership.outlet as unknown as { entitled_plan?: string })?.entitled_plan;

  if (entitledPlan === "unconfirmed") {
    return NextResponse.json(
      { error: "Package confirmation needed before approving an automated offer." },
      { status: 403 }
    );
  }
  if (entitledPlan === "studio") {
    return NextResponse.json(
      {
        error:
          "Studio is editing-only. You can explore estimates, but cannot approve an automated return offer on Studio.",
      },
      { status: 403 }
    );
  }

  // Revalidate current saved draft against trusted server clock before atomic approval RPC.
  const { data: draft } = await supabase
    .from("campaign_versions")
    .select("*")
    .eq("outlet_id", outletId)
    .eq("is_draft", true)
    .maybeSingle();

  if (!draft) {
    return NextResponse.json({ error: "No saved draft found to approve." }, { status: 404 });
  }

  const { data: activeVersion } = await supabase
    .from("campaign_versions")
    .select("active_dates")
    .eq("outlet_id", outletId)
    .eq("state", "approved")
    .limit(1)
    .maybeSingle();

  const { data: period } = await supabase
    .from("funding_periods")
    .select("spent_paise, reserved_paise")
    .eq("outlet_id", outletId)
    .order("start_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  const scheduleCheck = validateScheduleForDraft(
    {
      expectedRevision: draft.revision as number,
      name: draft.name as string,
      qualifyingPurchase: draft.qualifying_purchase as string,
      rewardItem: draft.reward_item as string,
      guestTerms: (draft.guest_terms as string) ?? "",
      periodStartDate: draft.period_start_date as string,
      periodEndDate: draft.period_end_date as string,
      weekday: draft.weekday as number,
      startTimeLocal: draft.start_time_local as string,
      endTimeLocal: draft.end_time_local as string,
      activeDates: (draft.active_dates as string[]) ?? [],
      comparisonDates: (draft.comparison_dates as string[]) ?? [],
      selectedPackage: entitledPlan as PlanSlug,
      rewardCostRupees: "",
      budgetCapRupees: "",
      expectedRedemptions: "",
      contributionRupees: "",
      staffExpenseRupees: "",
      extraExpenseRupees: "",
      replacedEditingSpendRupees: "",
      economicWarningAcknowledged: parsed.data.economicWarningAcknowledged,
    },
    new Date(),
    Array.isArray(activeVersion?.active_dates) ? (activeVersion.active_dates as string[]) : [],
    true
  );

  if (!scheduleCheck.ok) {
    return NextResponse.json(
      { error: scheduleCheck.errors[0] ?? "Schedule invalid for approval.", scheduleErrors: scheduleCheck.errors },
      { status: 400 }
    );
  }

  const financials = parseAndComputeDraftFinancials(
    {
      expectedRevision: draft.revision as number,
      name: draft.name as string,
      qualifyingPurchase: draft.qualifying_purchase as string,
      rewardItem: draft.reward_item as string,
      guestTerms: (draft.guest_terms as string) ?? "",
      periodStartDate: draft.period_start_date as string,
      periodEndDate: draft.period_end_date as string,
      weekday: draft.weekday as number,
      startTimeLocal: draft.start_time_local as string,
      endTimeLocal: draft.end_time_local as string,
      activeDates: (draft.active_dates as string[]) ?? [],
      comparisonDates: (draft.comparison_dates as string[]) ?? [],
      selectedPackage: entitledPlan as PlanSlug,
      rewardCostRupees: draft.reward_cost_paise ? String(Number(draft.reward_cost_paise) / 100) : "",
      budgetCapRupees: draft.budget_cap_paise !== null ? String(Number(draft.budget_cap_paise) / 100) : "",
      expectedRedemptions:
        draft.expected_redemptions !== null ? String(draft.expected_redemptions) : "",
      contributionRupees: draft.contribution_paise ? String(Number(draft.contribution_paise) / 100) : "",
      staffExpenseRupees:
        draft.staff_expense_paise !== null ? String(Number(draft.staff_expense_paise) / 100) : "",
      extraExpenseRupees:
        draft.extra_expense_paise !== null ? String(Number(draft.extra_expense_paise) / 100) : "0",
      replacedEditingSpendRupees: "",
      economicWarningAcknowledged: parsed.data.economicWarningAcknowledged,
    },
    {
      strictForApproval: true,
      packageOverride: entitledPlan as PlanSlug,
      spentRewardPaise: Number(period?.spent_paise ?? 0),
      reservedRewardPaise: Number(period?.reserved_paise ?? 0),
    }
  );

  if (Object.keys(financials.fieldErrors).length > 0 || !financials.computed) {
    return NextResponse.json(
      {
        error: "Complete all required financial fields with valid amounts before approving.",
        fieldErrors: financials.fieldErrors,
      },
      { status: 400 }
    );
  }

  if (financials.computed.exceedsBudgetCap) {
    return NextResponse.json(
      {
        error:
          "Forecast reward cost exceeds the available reward budget. Adjust volume, reward cost, or cap before approving.",
      },
      { status: 400 }
    );
  }

  if (
    financials.computed.requiresEconomicAcknowledgement &&
    !parsed.data.economicWarningAcknowledged &&
    !draft.economic_warning_acknowledged
  ) {
    return NextResponse.json(
      {
        error:
          "Acknowledge the economic shortfall warning before approving these terms.",
        code: "economic_warning_unacknowledged",
      },
      { status: 400 }
    );
  }

  const { data: approved, error } = await supabase.rpc("approve_campaign_draft", {
    p_outlet_id: outletId,
    p_expected_revision: parsed.data.expectedRevision,
    p_idempotency_key: parsed.data.idempotencyKey,
  });

  if (error) {
    if (error.code === "40001") {
      return NextResponse.json(
        {
          error:
            "Draft or commitments changed in another tab. Refresh before approving.",
          code: "stale_draft_revision",
        },
        { status: 409 }
      );
    }
    const messages: Record<string, string> = {
      package_confirmation_needed: "Package confirmation needed before approving.",
      studio_cannot_approve_automation:
        "Studio is editing-only and cannot approve an automated return offer.",
      no_future_return_date:
        "No future return date remains in this funded period.",
      cap_below_commitments:
        "Budget cap cannot be lowered below existing spent and reserved commitments.",
      cannot_remove_committed_date:
        "Cannot remove an active date that already has commitments.",
      unfunded_forecast:
        "Forecast reward cost exceeds the available reward budget.",
    };
    return NextResponse.json(
      { error: messages[error.message] ?? "Could not approve terms right now. Please retry." },
      { status: error.code === "42501" ? 403 : 400 }
    );
  }

  return NextResponse.json({
    approved,
    note: "Terms approved for future issuance. No real pass was created, no guest was notified, and nothing was published.",
  });
}
