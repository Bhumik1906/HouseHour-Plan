/**
 * HouseHour Phase 4 — Weekly Report Clock, Activity Reconciliation & 30-Day Economics
 *
 * CRITICAL INVARIANTS:
 * - Asia/Kolkata (UTC+05:30, no DST) completed Monday–Sunday weeks (inclusive start,
 *   exclusive next Monday 00:00:00 IST).
 * - Scheduled generation defaults to Monday 08:00 IST (02:30 UTC).
 * - Never divide weekly redemptions by weekly issued passes as "conversion".
 * - Period fees / staff / extra expenses enter a 30-day calculation ONCE (never summed
 *   across weekly reports).
 * - All money uses integer paise; ceiling division for whole extra paid bills.
 */

import { ceilDivInt, floorDivInt, PACKAGE_FEES_PAISE } from "./finance";
import { addCalendarDays, getDayOfWeek, getIstParts } from "./schedule";
import { formatPaiseToINR, type PlanSlug } from "./pricing";
import {
  evaluateBillComparison,
  selectReportRecommendation,
  type BillComparisonResult,
  type ReportRecommendation,
  type WindowBillObservation,
} from "./bill-comparison";

export const REPORT_CALC_VERSION = "p4.v1";

export interface ReportWeekBounds {
  weekStartDate: string; // Monday YYYY-MM-DD (IST)
  weekEndDate: string; // Sunday YYYY-MM-DD (IST)
  startAtIso: string; // Mon 00:00:00+05:30 inclusive
  cutoffAtIso: string; // Next Mon 00:00:00+05:30 exclusive
}

/** Return the completed Monday–Sunday IST week immediately before `serverNow`. */
export function getLatestCompletedWeek(serverNow: Date): ReportWeekBounds {
  const todayIst = getIstParts(serverNow).isoDate;
  const dow = getDayOfWeek(todayIst); // 0=Sun, 1=Mon ... 6=Sat
  const daysSinceMonday = dow === 0 ? 6 : dow - 1;
  const currentMonday = addCalendarDays(todayIst, -daysSinceMonday);
  const prevMonday = addCalendarDays(currentMonday, -7);
  return getWeekBoundsFromMonday(prevMonday);
}

export function getWeekBoundsFromMonday(mondayIso: string): ReportWeekBounds {
  if (getDayOfWeek(mondayIso) !== 1) {
    throw new Error(`Expected Monday YYYY-MM-DD, received: ${mondayIso}`);
  }
  const sundayIso = addCalendarDays(mondayIso, 6);
  const nextMondayIso = addCalendarDays(mondayIso, 7);
  return {
    weekStartDate: mondayIso,
    weekEndDate: sundayIso,
    startAtIso: `${mondayIso}T00:00:00+05:30`,
    cutoffAtIso: `${nextMondayIso}T00:00:00+05:30`,
  };
}

export function formatWeekRangeLabel(weekStartIso: string, weekEndIso: string): string {
  const [y1, m1, d1] = weekStartIso.split("-").map(Number) as [number, number, number];
  const [y2, m2, d2] = weekEndIso.split("-").map(Number) as [number, number, number];
  const monthFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", month: "long" });
  const m1Name = monthFmt.format(new Date(Date.UTC(y1, m1 - 1, d1, 12)));
  const m2Name = monthFmt.format(new Date(Date.UTC(y2, m2 - 1, d2, 12)));

  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${m1Name} ${y1}`;
  if (y1 === y2) return `${d1} ${m1Name} – ${d2} ${m2Name} ${y1}`;
  return `${d1} ${m1Name} ${y1} – ${d2} ${m2Name} ${y2}`;
}

export interface PassRecordForReport {
  id: string;
  fundingPeriodId: string;
  approvedVersionId: string;
  returnDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  rewardCostPaise: number;
  claimedAtIso: string;
  redeemedAtIso: string | null;
  /** Effective expiry timestamp = ist_window_end (even if reconciliation job ran late!) */
  effectiveExpiryAtIso: string;
  status: "active" | "used" | "expired" | "corrected";
}

export interface CorrectionRecordForReport {
  id: string;
  passId: string;
  fundingPeriodId: string;
  previousStatus: string;
  newStatus: string;
  returnFunds: boolean;
  amountPaise: number;
  accountingEffect: string;
  reason: string;
  createdAtIso: string;
}

export interface FundingPeriodForReport {
  id: string;
  startDate: string;
  endDate: string;
  selectedPackage: PlanSlug;
  budgetCapPaise: number;
  staffExpensePaise: number;
  extraExpensePaise: number;
  contributionPaise: number | null;
  unitCostPaise: number | null;
}

export interface PeriodEconomicsSummary {
  fundingPeriodId: string;
  startDate: string;
  endDate: string;
  selectedPackage: PlanSlug;
  feePaise: number;
  staffExpensePaise: number;
  extraExpensePaise: number;
  budgetCapPaise: number;
  redemptionsCount: number;
  reservedCount: number;
  spentPaise: number;
  reservedPaise: number;
  availablePaise: number;
  capacityRemaining: number | null;
  periodCostAtRecordedUsePaise: number;
  periodCostIfReservedUsedPaise: number;
  contributionPaise: number | null;
  breakEvenRecordedOrders: number | null;
  breakEvenIfReservedUsedOrders: number | null;
  shortfallAtCurrentRedemptionsPaise: number | null;
  shortfallExplanation: string | null;
}

export interface WeeklyReportComputation {
  weekStartDate: string;
  weekEndDate: string;
  cutoffAtIso: string;
  status: "generated" | "partial_initial" | "no_activity" | "held_for_review";
  isPartial: boolean;
  hasIncompleteCohort: boolean;
  // Reconciled activity equation
  openingOutstanding: number;
  issuedCount: number;
  redeemedCount: number;
  expiredCount: number;
  correctionNetOutstanding: number;
  closingOutstanding: number;
  reconciliationOk: boolean;
  diagnosticNote: string | null;
  // Weekly money at ORIGINAL unit costs
  weeklyRewardSpendPaise: number;
  weeklyIssuedReservePaise: number;
  weeklyExpiredReleasePaise: number;
  // Cohort outcomes for passes ISSUED THIS WEEK (strictly separated from weekly activity!)
  cohortIssuedCount: number;
  cohortRedeemedCount: number;
  cohortExpiredCount: number;
  cohortOutstandingCount: number;
  cohortRedemptionRatePct: number | null; // null when cohortIssuedCount === 0
  // Separate funding-period summaries (never adds a second full fee across boundary!)
  periodSummaries: PeriodEconomicsSummary[];
  correctionEvents: CorrectionRecordForReport[];
  comparisonSummary: BillComparisonResult;
  economicsSummary: {
    primaryPeriodId: string | null;
    assumptionsLabel: string;
    excludesFutureIssues: true;
  };
  recommendation: ReportRecommendation;
  takeawayText: string;
}

function ms(iso: string): number {
  return new Date(iso).getTime();
}

/**
 * Pure deterministic weekly report builder operating on a consistent snapshot.
 * Enforces exact Monday 00:00:00 IST inclusive to next Monday 00:00:00 IST exclusive boundaries.
 */
export function buildWeeklyReport(input: {
  outletCreatedAtIso: string;
  week: ReportWeekBounds;
  passes: readonly PassRecordForReport[];
  corrections: readonly CorrectionRecordForReport[];
  fundingPeriods: readonly FundingPeriodForReport[];
  billObservations: readonly WindowBillObservation[];
  serverNowIso?: string;
}): WeeklyReportComputation {
  const startMs = ms(input.week.startAtIso);
  const cutoffMs = ms(input.week.cutoffAtIso);
  const outletCreatedMs = ms(input.outletCreatedAtIso);
  const nowMs = input.serverNowIso ? ms(input.serverNowIso) : cutoffMs;

  const isPartial = nowMs < cutoffMs;
  const isInitialPartial = outletCreatedMs > startMs && outletCreatedMs < cutoffMs;

  // Classify each pass deterministically at `startMs` (opening) and `cutoffMs` (closing).
  function stateAt(pass: PassRecordForReport, atMs: number): "none" | "outstanding" | "redeemed" | "expired" {
    if (ms(pass.claimedAtIso) >= atMs) return "none";
    if (pass.redeemedAtIso && ms(pass.redeemedAtIso) < atMs) return "redeemed";
    // Use effectiveExpiryAtIso even if background reconciliation ran later!
    if (ms(pass.effectiveExpiryAtIso) <= atMs) return "expired";
    return "outstanding";
  }

  let openingOutstanding = 0;
  let issuedCount = 0;
  let redeemedCount = 0;
  let expiredCount = 0;
  let weeklyRewardSpendPaise = 0;
  let weeklyIssuedReservePaise = 0;
  let weeklyExpiredReleasePaise = 0;

  let cohortIssuedCount = 0;
  let cohortRedeemedCount = 0;
  let cohortExpiredCount = 0;
  let cohortOutstandingCount = 0;

  // Corrections applied inside [startMs, cutoffMs)
  const weeklyCorrections = input.corrections.filter((c) => {
    const t = ms(c.createdAtIso);
    return t >= startMs && t < cutoffMs;
  });

  // Track passes whose active reservation was explicitly released by owner correction inside week
  const correctionReleasedBeforeCutoff = new Map<string, number>();
  for (const c of weeklyCorrections) {
    if (c.returnFunds && c.previousStatus === "active") {
      correctionReleasedBeforeCutoff.set(c.passId, ms(c.createdAtIso));
    }
  }

  let correctionNetOutstanding = 0;
  for (const p of input.passes) {
    const sOpen = stateAt(p, startMs);
    const sClose = stateAt(p, cutoffMs);

    if (sOpen === "outstanding") openingOutstanding += 1;

    const claimedMs = ms(p.claimedAtIso);
    if (claimedMs >= startMs && claimedMs < cutoffMs) {
      issuedCount += 1;
      weeklyIssuedReservePaise += p.rewardCostPaise;

      // Cohort outcome strictly for passes ISSUED this week
      cohortIssuedCount += 1;
      if (sClose === "redeemed") cohortRedeemedCount += 1;
      else if (sClose === "expired") cohortExpiredCount += 1;
      else cohortOutstandingCount += 1;
    }

    if (p.redeemedAtIso) {
      const rMs = ms(p.redeemedAtIso);
      if (rMs >= startMs && rMs < cutoffMs) {
        redeemedCount += 1;
        weeklyRewardSpendPaise += p.rewardCostPaise;
      }
    }

    const expMs = ms(p.effectiveExpiryAtIso);
    const wasRedeemedBeforeExp = p.redeemedAtIso && ms(p.redeemedAtIso) < expMs;
    const wasCorrectedReleased = correctionReleasedBeforeCutoff.has(p.id);
    if (!wasRedeemedBeforeExp && !wasCorrectedReleased && expMs > startMs && expMs <= cutoffMs) {
      expiredCount += 1;
      weeklyExpiredReleasePaise += p.rewardCostPaise;
    } else if (wasCorrectedReleased && sClose === "outstanding") {
      // Explicit correction closed an outstanding pass -> net -1 outstanding
      correctionNetOutstanding -= 1;
    }
  }

  // Exact closing equation: opening + issued - redeemed - expired + correctionNetOutstanding
  const expectedClosing =
    openingOutstanding +
    issuedCount -
    redeemedCount -
    expiredCount +
    correctionNetOutstanding;

  let actualClosing = 0;
  for (const p of input.passes) {
    if (
      stateAt(p, cutoffMs) === "outstanding" &&
      !correctionReleasedBeforeCutoff.has(p.id)
    ) {
      actualClosing += 1;
    }
  }

  const reconciliationOk = expectedClosing === actualClosing && actualClosing >= 0;
  const diagnosticNote = reconciliationOk
    ? null
    : `Reconciliation mismatch: expected closing ${expectedClosing}, observed ${actualClosing}. Held for review.`;

  // Separate funding-period totals at cutoffMs (each fee counted ONCE per period).
  const periodSummaries: PeriodEconomicsSummary[] = input.fundingPeriods.map((fp) => {
    const periodPasses = input.passes.filter((p) => p.fundingPeriodId === fp.id);
    let spentPaise = 0;
    let reservedPaise = 0;
    let redemptionsCount = 0;
    let reservedCount = 0;

    // Subtract explicit returned spent funds from owner corrections in this period up to cutoff
    const spentReturnedPaise = input.corrections
      .filter(
        (c) =>
          c.fundingPeriodId === fp.id &&
          c.returnFunds &&
          c.previousStatus === "used" &&
          ms(c.createdAtIso) < cutoffMs
      )
      .reduce((sum, c) => sum + c.amountPaise, 0);

    for (const p of periodPasses) {
      const s = stateAt(p, cutoffMs);
      if (s === "redeemed") {
        spentPaise += p.rewardCostPaise;
        redemptionsCount += 1;
      } else if (s === "outstanding" && !correctionReleasedBeforeCutoff.has(p.id)) {
        reservedPaise += p.rewardCostPaise;
        reservedCount += 1;
      }
    }

    spentPaise = Math.max(0, spentPaise - spentReturnedPaise);
    const availablePaise = fp.budgetCapPaise - spentPaise - reservedPaise;
    const feePaise = PACKAGE_FEES_PAISE[fp.selectedPackage];
    const capacityRemaining =
      fp.unitCostPaise && fp.unitCostPaise > 0
        ? floorDivInt(Math.max(0, availablePaise), fp.unitCostPaise)
        : null;

    const periodCostAtRecordedUsePaise =
      feePaise + fp.staffExpensePaise + fp.extraExpensePaise + spentPaise;
    const periodCostIfReservedUsedPaise =
      periodCostAtRecordedUsePaise + reservedPaise;

    const validContrib = fp.contributionPaise && fp.contributionPaise > 0 ? fp.contributionPaise : null;
    const breakEvenRecordedOrders = validContrib
      ? ceilDivInt(periodCostAtRecordedUsePaise, validContrib)
      : null;
    const breakEvenIfReservedUsedOrders = validContrib
      ? ceilDivInt(periodCostIfReservedUsedPaise, validContrib)
      : null;

    let shortfallAtCurrentRedemptionsPaise: number | null = null;
    let shortfallExplanation: string | null = null;
    if (validContrib && redemptionsCount > 0) {
      const bestCaseFromRedemptions = redemptionsCount * validContrib;
      if (bestCaseFromRedemptions < periodCostAtRecordedUsePaise) {
        shortfallAtCurrentRedemptionsPaise =
          periodCostAtRecordedUsePaise - bestCaseFromRedemptions;
        shortfallExplanation = `Even if all ${redemptionsCount} redeemed orders were extra, the 30-day cost (${formatPaiseToINR(periodCostAtRecordedUsePaise)}) would still be ${formatPaiseToINR(shortfallAtCurrentRedemptionsPaise)} short from those bills alone. This is a break-even condition, not an observed loss.`;
      }
    }

    return {
      fundingPeriodId: fp.id,
      startDate: fp.startDate,
      endDate: fp.endDate,
      selectedPackage: fp.selectedPackage,
      feePaise,
      staffExpensePaise: fp.staffExpensePaise,
      extraExpensePaise: fp.extraExpensePaise,
      budgetCapPaise: fp.budgetCapPaise,
      redemptionsCount,
      reservedCount,
      spentPaise,
      reservedPaise,
      availablePaise,
      capacityRemaining,
      periodCostAtRecordedUsePaise,
      periodCostIfReservedUsedPaise,
      contributionPaise: validContrib,
      breakEvenRecordedOrders,
      breakEvenIfReservedUsedOrders,
      shortfallAtCurrentRedemptionsPaise,
      shortfallExplanation,
    };
  });

  const primaryPeriod = periodSummaries[periodSummaries.length - 1] ?? null;
  const comparisonSummary = evaluateBillComparison(input.billObservations);
  const hasShortfallWarning = periodSummaries.some(
    (p) => p.shortfallAtCurrentRedemptionsPaise !== null
  );

  const recommendation = selectReportRecommendation({
    reconciliationOk,
    availableRewardPaise: primaryPeriod?.availablePaise ?? 0,
    unitCostPaise: primaryPeriod ? input.fundingPeriods[input.fundingPeriods.length - 1]?.unitCostPaise ?? null : null,
    hasShortfallWarning,
    comparisonStatus: comparisonSummary.status,
    possibleTimeShifting: comparisonSummary.possibleTimeShifting,
  });

  const hasActivity =
    openingOutstanding > 0 ||
    issuedCount > 0 ||
    redeemedCount > 0 ||
    expiredCount > 0 ||
    weeklyCorrections.length > 0;

  const status: WeeklyReportComputation["status"] = !reconciliationOk
    ? "held_for_review"
    : isInitialPartial
      ? "partial_initial"
      : !hasActivity
        ? "no_activity"
        : "generated";

  const takeawayText = !reconciliationOk
    ? "This week’s numbers need a quick check before acting on the budget."
    : !hasActivity
      ? "No pass activity was recorded during this week."
      : primaryPeriod && primaryPeriod.capacityRemaining !== null
        ? `${redeemedCount} pass${redeemedCount === 1 ? " was" : "es were"} used this week. You have ${formatPaiseToINR(Math.max(0, primaryPeriod.availablePaise))} left for ${primaryPeriod.capacityRemaining} more reward${primaryPeriod.capacityRemaining === 1 ? "" : "s"}.`
        : `${redeemedCount} pass${redeemedCount === 1 ? " was" : "es were"} used this week (${issuedCount} newly issued, ${expiredCount} expired).`;

  return {
    weekStartDate: input.week.weekStartDate,
    weekEndDate: input.week.weekEndDate,
    cutoffAtIso: input.week.cutoffAtIso,
    status,
    isPartial: isPartial || isInitialPartial,
    hasIncompleteCohort: cohortOutstandingCount > 0,
    openingOutstanding,
    issuedCount,
    redeemedCount,
    expiredCount,
    correctionNetOutstanding,
    closingOutstanding: actualClosing,
    reconciliationOk,
    diagnosticNote,
    weeklyRewardSpendPaise,
    weeklyIssuedReservePaise,
    weeklyExpiredReleasePaise,
    cohortIssuedCount,
    cohortRedeemedCount,
    cohortExpiredCount,
    cohortOutstandingCount,
    cohortRedemptionRatePct:
      cohortIssuedCount > 0
        ? Math.round((cohortRedeemedCount / cohortIssuedCount) * 1000) / 10
        : null,
    periodSummaries,
    correctionEvents: weeklyCorrections,
    comparisonSummary,
    economicsSummary: {
      primaryPeriodId: primaryPeriod?.fundingPeriodId ?? null,
      assumptionsLabel:
        "Break-even scenarios exclude future new issues. Owner-supplied unit costs are labelled as estimates even when pass activity is verified.",
      excludesFutureIssues: true,
    },
    recommendation,
    takeawayText,
  };
}
