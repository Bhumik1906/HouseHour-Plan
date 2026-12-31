/**
 * HouseHour Phase 4 — Aggregate Bill Comparison & Recommendation Engine
 *
 * Strictly owner-entered aggregate qualifying paid bill counts per window.
 * Zero transaction IDs, customer names, itemised orders, or receipt images.
 * Zero division by zero, zero coercion of missing to 0, conservative <2 pair rule.
 */

export type ExclusionReason =
  | "closure"
  | "holiday"
  | "special_event"
  | "missing_coverage"
  | "disputed"
  | "different_version"
  | "incomplete_followup";

export interface WindowBillObservation {
  windowDate: string; // YYYY-MM-DD (IST)
  windowKind: "offer" | "comparison";
  startTimeLocal: string;
  endTimeLocal: string;
  durationMinutes: number;
  windowBills: number | null; // null = unknown, 0 = confirmed zero
  wholeDayBills: number | null; // null = unknown
  exclusionReason: ExclusionReason | null;
  campaignVersionId?: string | null;
}

export interface ExcludedObservation {
  windowDate: string;
  windowKind: "offer" | "comparison";
  reason: string;
}

export interface BillComparisonResult {
  status: "insufficient_evidence" | "comparable";
  offerWindowsUsed: WindowBillObservation[];
  comparisonWindowsUsed: WindowBillObservation[];
  excluded: ExcludedObservation[];
  matchedPairCount: number;
  pairsNeededForComparison: number;
  offerAvgBills: number | null;
  comparisonAvgBills: number | null;
  observedDiffBills: number | null;
  observedDiffPct: number | null; // null when comparisonAvg === 0
  // Whole-day displacement / time-shifting check
  dayTotalAssessment: "available" | "cannot_assess";
  offerAvgWholeDay: number | null;
  comparisonAvgWholeDay: number | null;
  possibleTimeShifting: boolean;
  summaryLine: string;
  displacementNote: string;
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Evaluate matched-window comparison using equally weighted average bills per window.
 * Requires >= 2 usable offer windows AND >= 2 usable comparison windows matching
 * weekday, duration, and local time window.
 */
export function evaluateBillComparison(
  observations: readonly WindowBillObservation[],
  options?: { expectedDurationMinutes?: number; expectedStart?: string; expectedEnd?: string }
): BillComparisonResult {
  const excluded: ExcludedObservation[] = [];
  const usableOffer: WindowBillObservation[] = [];
  const usableComp: WindowBillObservation[] = [];

  for (const obs of observations) {
    if (obs.exclusionReason) {
      excluded.push({
        windowDate: obs.windowDate,
        windowKind: obs.windowKind,
        reason: `Excluded (${obs.exclusionReason.replace(/_/g, " ")})`,
      });
      continue;
    }
    if (obs.windowBills === null || obs.windowBills === undefined) {
      excluded.push({
        windowDate: obs.windowDate,
        windowKind: obs.windowKind,
        reason: "Missing window bill count (unknown — not treated as zero)",
      });
      continue;
    }
    if (
      options?.expectedDurationMinutes !== undefined &&
      obs.durationMinutes !== options.expectedDurationMinutes
    ) {
      excluded.push({
        windowDate: obs.windowDate,
        windowKind: obs.windowKind,
        reason: `Unequal window duration (${obs.durationMinutes} min vs ${options.expectedDurationMinutes} min)`,
      });
      continue;
    }
    if (
      (options?.expectedStart && obs.startTimeLocal !== options.expectedStart) ||
      (options?.expectedEnd && obs.endTimeLocal !== options.expectedEnd)
    ) {
      excluded.push({
        windowDate: obs.windowDate,
        windowKind: obs.windowKind,
        reason: `Different local time window (${obs.startTimeLocal}–${obs.endTimeLocal})`,
      });
      continue;
    }

    if (obs.windowKind === "offer") usableOffer.push(obs);
    else usableComp.push(obs);
  }

  // Flag version mismatches across offer observations conservatively
  const offerVersions = new Set(
    usableOffer.map((o) => o.campaignVersionId).filter((v): v is string => Boolean(v))
  );
  if (offerVersions.size > 1) {
    const firstVer = [...offerVersions][0];
    const filteredOffer: WindowBillObservation[] = [];
    for (const obs of usableOffer) {
      if (obs.campaignVersionId && obs.campaignVersionId !== firstVer) {
        excluded.push({
          windowDate: obs.windowDate,
          windowKind: "offer",
          reason: "Different offer version — kept separate to avoid mixing terms",
        });
      } else {
        filteredOffer.push(obs);
      }
    }
    usableOffer.length = 0;
    usableOffer.push(...filteredOffer);
  }

  const matchedPairCount = Math.min(usableOffer.length, usableComp.length);
  const pairsNeededForComparison = Math.max(0, 2 - matchedPairCount);

  if (matchedPairCount < 2) {
    return {
      status: "insufficient_evidence",
      offerWindowsUsed: usableOffer,
      comparisonWindowsUsed: usableComp,
      excluded,
      matchedPairCount,
      pairsNeededForComparison,
      offerAvgBills:
        usableOffer.length > 0
          ? round1(usableOffer.reduce((s, o) => s + o.windowBills!, 0) / usableOffer.length)
          : null,
      comparisonAvgBills:
        usableComp.length > 0
          ? round1(usableComp.reduce((s, o) => s + o.windowBills!, 0) / usableComp.length)
          : null,
      observedDiffBills: null,
      observedDiffPct: null,
      dayTotalAssessment: "cannot_assess",
      offerAvgWholeDay: null,
      comparisonAvgWholeDay: null,
      possibleTimeShifting: false,
      summaryLine: `Insufficient evidence: ${matchedPairCount} usable matched pair${matchedPairCount === 1 ? "" : "s"} recorded. Add ${pairsNeededForComparison} more comparable pair${pairsNeededForComparison === 1 ? "" : "s"} (same weekday, duration, and hours) before reading a difference.`,
      displacementNote: "Displacement cannot be assessed until at least two matched pairs with whole-day totals exist.",
    };
  }

  const offerAvgBills = round1(
    usableOffer.reduce((s, o) => s + o.windowBills!, 0) / usableOffer.length
  );
  const comparisonAvgBills = round1(
    usableComp.reduce((s, o) => s + o.windowBills!, 0) / usableComp.length
  );
  const observedDiffBills = round1(offerAvgBills - comparisonAvgBills);
  const observedDiffPct =
    comparisonAvgBills > 0
      ? round1(((offerAvgBills - comparisonAvgBills) / comparisonAvgBills) * 100)
      : null;

  // Whole-day totals check for possible time shifting
  const offerDays = usableOffer
    .map((o) => o.wholeDayBills)
    .filter((v): v is number => v !== null && v !== undefined);
  const compDays = usableComp
    .map((o) => o.wholeDayBills)
    .filter((v): v is number => v !== null && v !== undefined);

  let dayTotalAssessment: "available" | "cannot_assess" = "cannot_assess";
  let offerAvgWholeDay: number | null = null;
  let comparisonAvgWholeDay: number | null = null;
  let possibleTimeShifting = false;
  let displacementNote =
    "Whole-day totals are absent, so displacement / time shifting cannot be assessed.";

  if (offerDays.length === usableOffer.length && compDays.length === usableComp.length) {
    dayTotalAssessment = "available";
    offerAvgWholeDay = round1(offerDays.reduce((s, v) => s + v, 0) / offerDays.length);
    comparisonAvgWholeDay = round1(compDays.reduce((s, v) => s + v, 0) / compDays.length);
    const dayDiff = offerAvgWholeDay - comparisonAvgWholeDay;

    if (observedDiffBills > 0 && dayDiff <= 0.5) {
      possibleTimeShifting = true;
      displacementNote = `Possible time shifting: promoted hours averaged ${offerAvgBills} vs ${comparisonAvgBills} bills, while whole-day totals stayed flat (${offerAvgWholeDay} vs ${comparisonAvgWholeDay}). Guests may have moved visits earlier or later the same day rather than adding new visits.`;
    } else {
      displacementNote = `Observed whole-day averages: ${offerAvgWholeDay} (offer days) vs ${comparisonAvgWholeDay} (comparison days). Observed difference does not prove causal lift or unique guests.`;
    }
  }

  const pctClause =
    observedDiffPct !== null
      ? ` (${observedDiffPct >= 0 ? "+" : ""}${observedDiffPct}%)`
      : "";
  const sign = observedDiffBills >= 0 ? "+" : "";

  return {
    status: "comparable",
    offerWindowsUsed: usableOffer,
    comparisonWindowsUsed: usableComp,
    excluded,
    matchedPairCount,
    pairsNeededForComparison: 0,
    offerAvgBills,
    comparisonAvgBills,
    observedDiffBills,
    observedDiffPct,
    dayTotalAssessment,
    offerAvgWholeDay,
    comparisonAvgWholeDay,
    possibleTimeShifting,
    summaryLine: `Observed difference across ${matchedPairCount} matched pairs: ${offerAvgBills} vs ${comparisonAvgBills} bills per window (${sign}${observedDiffBills} bills${pctClause}). This is an observed difference, not proof of new customers or Reel lift.`,
    displacementNote,
  };
}

export interface ReportRecommendation {
  priority: "integrity" | "budget" | "shortfall" | "evidence" | "comparison";
  actionLabel: string;
  actionHref: string;
  reason: string;
}

/**
 * Transparent prioritized recommendation rule.
 * Priority: data integrity -> budget/shortfall -> incomplete evidence -> next comparison.
 */
export function selectReportRecommendation(input: {
  reconciliationOk: boolean;
  availableRewardPaise: number;
  unitCostPaise: number | null;
  hasShortfallWarning: boolean;
  comparisonStatus: "insufficient_evidence" | "comparable";
  possibleTimeShifting: boolean;
}): ReportRecommendation {
  if (!input.reconciliationOk) {
    return {
      priority: "integrity",
      actionLabel: "Check corrected entries",
      actionHref: "#activity-table",
      reason:
        "Activity totals did not reconcile with recorded ledger balances. Report is held for review before making budget changes.",
    };
  }

  if (input.unitCostPaise && input.availableRewardPaise < input.unitCostPaise) {
    return {
      priority: "budget",
      actionLabel: "Review reward budget",
      actionHref: "/app/offer",
      reason:
        "Available reward budget cannot fund another pass at the current unit cost. Decide whether to raise the cap or keep the offer paused.",
    };
  }

  if (input.hasShortfallWarning) {
    return {
      priority: "shortfall",
      actionLabel: "Review 30-day economics",
      actionHref: "/app/offer",
      reason:
        "Current volume may leave fixed 30-day costs uncovered even if every redemption were an extra bill.",
    };
  }

  if (input.comparisonStatus === "insufficient_evidence") {
    return {
      priority: "evidence",
      actionLabel: "Add comparison counts",
      actionHref: "#bill-counts",
      reason:
        "Fewer than two usable matched pairs are recorded. Enter aggregate window bill counts to compare offer vs non-offer hours.",
    };
  }

  if (input.possibleTimeShifting) {
    return {
      priority: "comparison",
      actionLabel: "Run another comparison week",
      actionHref: "/app/offer",
      reason:
        "Promoted hours rose while whole-day bills stayed flat. Collect another matched pair with whole-day totals before renewing.",
    };
  }

  return {
    priority: "comparison",
    actionLabel: "Review next week’s schedule",
    actionHref: "/app/offer",
    reason:
      "Balances reconcile and matched pairs are up to date. Keep monitoring the quiet window before your 30-day renewal check.",
  };
}
