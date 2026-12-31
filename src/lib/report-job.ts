import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildWeeklyReport,
  getLatestCompletedWeek,
  getWeekBoundsFromMonday,
  REPORT_CALC_VERSION,
  type CorrectionRecordForReport,
  type FundingPeriodForReport,
  type PassRecordForReport,
} from "./reports";
import type { ExclusionReason, WindowBillObservation } from "./bill-comparison";
import type { PlanSlug } from "./pricing";

/**
 * Generates or revises a single outlet's weekly report atomically.
 * Errors are isolated per outlet by the batch runner.
 */
export async function generateWeeklyReportForOutlet(
  admin: SupabaseClient,
  outletId: string,
  options?: { weekStartMonday?: string; revisionReason?: string; forceRevision?: boolean; serverNow?: Date }
) {
  const serverNow = options?.serverNow ?? new Date();
  const week = options?.weekStartMonday
    ? getWeekBoundsFromMonday(options.weekStartMonday)
    : getLatestCompletedWeek(serverNow);

  const { data: outlet, error: outletErr } = await admin
    .from("outlets")
    .select("id, created_at, entitled_plan")
    .eq("id", outletId)
    .single();
  if (outletErr || !outlet) {
    throw new Error(`outlet_not_found:${outletId}`);
  }

  const [{ data: periods }, { data: versions }, { data: passes }, { data: corrections }, { data: bills }] =
    await Promise.all([
      admin.from("funding_periods").select("*").eq("outlet_id", outletId).order("start_date", { ascending: true }),
      admin.from("campaign_versions").select("*").eq("outlet_id", outletId),
      admin.from("return_passes").select("*").eq("outlet_id", outletId),
      admin.from("accounting_corrections").select("*").eq("outlet_id", outletId),
      admin.from("window_bill_counts").select("*").eq("outlet_id", outletId).order("window_date", { ascending: true }),
    ]);

  // Only include funding periods that overlap the week OR have passes active in the week.
  const mappedPeriods: FundingPeriodForReport[] = (periods ?? []).map((fp) => {
    const linkedVersion = (versions ?? []).find(
      (v) => v.funding_period_id === fp.id && (v.state === "approved" || v.state === "superseded")
    );
    const pkg = ((linkedVersion?.selected_package as string) ??
      (outlet.entitled_plan === "campaign_partner" ? "campaign_partner" : "automate")) as PlanSlug;

    return {
      id: fp.id as string,
      startDate: fp.start_date as string,
      endDate: fp.end_date as string,
      selectedPackage: pkg === "studio" ? "automate" : pkg,
      budgetCapPaise: Number(fp.budget_cap_paise ?? 0),
      staffExpensePaise: Number(linkedVersion?.staff_expense_paise ?? 0),
      extraExpensePaise: Number(linkedVersion?.extra_expense_paise ?? 0),
      contributionPaise:
        linkedVersion?.contribution_paise !== null && linkedVersion?.contribution_paise !== undefined
          ? Number(linkedVersion.contribution_paise)
          : null,
      unitCostPaise:
        linkedVersion?.reward_cost_paise !== null && linkedVersion?.reward_cost_paise !== undefined
          ? Number(linkedVersion.reward_cost_paise)
          : null,
    };
  });

  const mappedPasses: PassRecordForReport[] = (passes ?? []).map((p) => ({
    id: p.id as string,
    fundingPeriodId: p.funding_period_id as string,
    approvedVersionId: p.approved_version_id as string,
    returnDate: p.return_date as string,
    startTimeLocal: p.start_time_local as string,
    endTimeLocal: p.end_time_local as string,
    rewardCostPaise: Number(p.reward_cost_paise),
    claimedAtIso: p.claimed_at as string,
    redeemedAtIso: (p.redeemed_at as string | null) ?? null,
    effectiveExpiryAtIso: `${p.return_date}T${p.end_time_local}:00+05:30`,
    status: p.status as PassRecordForReport["status"],
  }));

  const mappedCorrections: CorrectionRecordForReport[] = (corrections ?? []).map((c) => ({
    id: c.id as string,
    passId: c.pass_id as string,
    fundingPeriodId: c.funding_period_id as string,
    previousStatus: c.previous_status as string,
    newStatus: c.new_status as string,
    returnFunds: Boolean(c.return_funds),
    amountPaise: Number(c.amount_paise ?? 0),
    accountingEffect: c.accounting_effect as string,
    reason: c.reason as string,
    createdAtIso: c.created_at as string,
  }));

  const mappedBills: WindowBillObservation[] = (bills ?? []).map((b) => ({
    windowDate: b.window_date as string,
    windowKind: b.window_kind as "offer" | "comparison",
    startTimeLocal: b.start_time_local as string,
    endTimeLocal: b.end_time_local as string,
    durationMinutes: Number(b.duration_minutes),
    windowBills: b.window_bills === null ? null : Number(b.window_bills),
    wholeDayBills: b.whole_day_bills === null ? null : Number(b.whole_day_bills),
    exclusionReason: (b.exclusion_reason as ExclusionReason | null) ?? null,
    campaignVersionId: (b.campaign_version_id as string | null) ?? null,
  }));

  const computed = buildWeeklyReport({
    outletCreatedAtIso: outlet.created_at as string,
    week,
    passes: mappedPasses,
    corrections: mappedCorrections,
    fundingPeriods: mappedPeriods,
    billObservations: mappedBills,
    serverNowIso: serverNow.toISOString(),
  });

  const payload = {
    outletId,
    weekStartDate: computed.weekStartDate,
    weekEndDate: computed.weekEndDate,
    cutoffAt: computed.cutoffAtIso,
    status: computed.status,
    calculationVersion: REPORT_CALC_VERSION,
    isPartial: computed.isPartial,
    hasIncompleteCohort: computed.hasIncompleteCohort,
    openingOutstanding: computed.openingOutstanding,
    issuedCount: computed.issuedCount,
    redeemedCount: computed.redeemedCount,
    expiredCount: computed.expiredCount,
    correctionNetOutstanding: computed.correctionNetOutstanding,
    closingOutstanding: computed.closingOutstanding,
    weeklyRewardSpendPaise: computed.weeklyRewardSpendPaise,
    weeklyIssuedReservePaise: computed.weeklyIssuedReservePaise,
    weeklyExpiredReleasePaise: computed.weeklyExpiredReleasePaise,
    cohortIssuedCount: computed.cohortIssuedCount,
    cohortRedeemedCount: computed.cohortRedeemedCount,
    cohortExpiredCount: computed.cohortExpiredCount,
    cohortOutstandingCount: computed.cohortOutstandingCount,
    periodSummaries: computed.periodSummaries,
    correctionEvents: computed.correctionEvents,
    comparisonSummary: computed.comparisonSummary,
    economicsSummary: computed.economicsSummary,
    recommendation: computed.recommendation,
    sourceRefs: {
      passCount: mappedPasses.length,
      correctionCount: mappedCorrections.length,
      billCount: mappedBills.length,
    },
    takeawayText: computed.takeawayText,
    diagnosticNote: computed.diagnosticNote,
    revisionReason: options?.revisionReason ?? "Scheduled generation",
    forceRevision: Boolean(options?.forceRevision),
  };

  const { data: saved, error: saveErr } = await admin.rpc("upsert_weekly_report_atomic", {
    p_payload: payload,
  });
  if (saveErr) throw saveErr;
  return saved;
}

/**
 * Process all outlets with strict per-outlet error isolation.
 * Logs counts only — zero customer or outlet private data.
 */
export async function runWeeklyReportsBatch(
  admin: SupabaseClient,
  options: { triggerKind: "scheduled" | "manual_cli" | "preview_api"; weekStartMonday?: string }
) {
  const week = options.weekStartMonday
    ? getWeekBoundsFromMonday(options.weekStartMonday)
    : getLatestCompletedWeek(new Date());

  const { data: runRow } = await admin
    .from("report_job_runs")
    .insert({
      week_start_date: week.weekStartDate,
      trigger_kind: options.triggerKind,
      status: "running",
    })
    .select("id")
    .single();

  const { data: outlets, error: listErr } = await admin.from("outlets").select("id");
  if (listErr) {
    if (runRow?.id) {
      await admin
        .from("report_job_runs")
        .update({
          status: "failed",
          error_summary: "failed_to_list_outlets",
          completed_at: new Date().toISOString(),
        })
        .eq("id", runRow.id);
    }
    throw listErr;
  }

  let processed = 0;
  let failed = 0;
  const failures: string[] = [];

  for (const outlet of outlets ?? []) {
    try {
      await generateWeeklyReportForOutlet(admin, outlet.id as string, {
        weekStartMonday: week.weekStartDate,
        revisionReason:
          options.triggerKind === "scheduled"
            ? "Scheduled Monday 08:00 IST generation"
            : `Manual catch-up (${options.triggerKind})`,
      });
      processed += 1;
    } catch (err) {
      failed += 1;
      failures.push(`${outlet.id}:${err instanceof Error ? err.message : "unknown_error"}`);
    }
  }

  const finalStatus =
    failed === 0 ? "completed" : processed > 0 ? "partial_failure" : "failed";

  if (runRow?.id) {
    await admin
      .from("report_job_runs")
      .update({
        status: finalStatus,
        outlets_processed: processed,
        outlets_failed: failed,
        error_summary: failures.length > 0 ? failures.join("; ").slice(0, 500) : null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", runRow.id);
  }

  return {
    weekStartDate: week.weekStartDate,
    weekEndDate: week.weekEndDate,
    status: finalStatus,
    outletsProcessed: processed,
    outletsFailed: failed,
  };
}
