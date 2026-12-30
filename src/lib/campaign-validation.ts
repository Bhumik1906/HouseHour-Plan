import { z } from "zod";
import {
  calculateCampaignFinance,
  parseRedemptionCount,
  parseRupeesToPaise,
  type CampaignFinanceResult,
} from "./finance";
import {
  compute30DayEndDate,
  listCandidateDatesInPeriod,
  validateOfferSchedule,
} from "./schedule";
import type { PlanSlug } from "./pricing";

export const campaignDraftPayloadSchema = z.object({
  expectedRevision: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(1, "Enter a campaign name.").max(120),
  qualifyingPurchase: z
    .string()
    .trim()
    .min(1, "Enter the qualifying return purchase.")
    .max(200),
  rewardItem: z.string().trim().min(1, "Enter the reward item.").max(160),
  guestTerms: z.string().trim().max(600).optional().default(""),
  periodStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid start date."),
  periodEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid end date."),
  weekday: z.number().int().min(0).max(6).default(3),
  startTimeLocal: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/).default("14:00"),
  endTimeLocal: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/).default("17:00"),
  activeDates: z.array(z.string()).default([]),
  comparisonDates: z.array(z.string()).default([]),
  selectedPackage: z.enum(["automate", "studio", "campaign_partner"]).default("automate"),
  // Raw rupee strings or empty (never silently coerced to zero!)
  rewardCostRupees: z.string().optional().default(""),
  budgetCapRupees: z.string().optional().default(""),
  expectedRedemptions: z.string().optional().default(""),
  contributionRupees: z.string().optional().default(""),
  staffExpenseRupees: z.string().optional().default(""),
  extraExpenseRupees: z.string().optional().default(""),
  replacedEditingSpendRupees: z.string().optional().default(""),
  economicWarningAcknowledged: z.boolean().optional().default(false),
});

export type CampaignDraftPayload = z.infer<typeof campaignDraftPayloadSchema>;

/** Starting template inspired by the standard Vadodara Wednesday example (NOT preapproved). */
export function buildDefaultDraftTemplate(startDateIso: string): CampaignDraftPayload {
  const periodEndDate = compute30DayEndDate(startDateIso);
  const wednesdays = listCandidateDatesInPeriod(startDateIso, 3);
  return {
    expectedRevision: null,
    name: "Wednesday Return Offer",
    qualifyingPurchase: "Buy 2 cold coffees",
    rewardItem: "1 mini brownie",
    guestTerms:
      "Save a return pass after paying on an earlier visit. Seeing a Reel does not earn a reward. One mini brownie per qualifying paid order inside the approved window.",
    periodStartDate: startDateIso,
    periodEndDate,
    weekday: 3,
    startTimeLocal: "14:00",
    endTimeLocal: "17:00",
    activeDates: wednesdays,
    comparisonDates: [],
    selectedPackage: "automate",
    rewardCostRupees: "20",
    budgetCapRupees: "1200",
    expectedRedemptions: "40",
    contributionRupees: "110",
    staffExpenseRupees: "250",
    extraExpenseRupees: "0",
    replacedEditingSpendRupees: "",
    economicWarningAcknowledged: false,
  };
}

export interface ParsedDraftFinancials {
  rewardCostPaise: number | null;
  budgetCapPaise: number | null;
  expectedRedemptions: number | null;
  contributionPaise: number | null;
  staffExpensePaise: number | null;
  extraExpensePaise: number | null;
  replacedEditingSpendPaise: number | null;
  fieldErrors: Record<string, string>;
  computed: CampaignFinanceResult | null;
}

/**
 * Re-parse and recompute financial fields strictly on the server.
 * When `strictForApproval` is false, blank fields remain null (incomplete drafts allowed)
 * while malformed/negative/over-precise values still produce errors.
 */
export function parseAndComputeDraftFinancials(
  payload: CampaignDraftPayload,
  options: {
    strictForApproval: boolean;
    packageOverride?: PlanSlug;
    spentRewardPaise?: number;
    reservedRewardPaise?: number;
    spentCount?: number;
    reservedCount?: number;
  }
): ParsedDraftFinancials {
  const fieldErrors: Record<string, string> = {};
  const strict = options.strictForApproval;

  function parseMoney(
    raw: string,
    key: string,
    label: string,
    allowZero: boolean
  ): number | null {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      if (strict) fieldErrors[key] = `${label} is required before approval.`;
      return null;
    }
    const res = parseRupeesToPaise(trimmed, { allowZero, fieldLabel: label });
    if (!res.ok) {
      fieldErrors[key] = res.error;
      return null;
    }
    return res.paise;
  }

  const rewardCostPaise = parseMoney(payload.rewardCostRupees, "rewardCostRupees", "Reward cost", false);
  const budgetCapPaise = parseMoney(payload.budgetCapRupees, "budgetCapRupees", "Reward budget cap", true);
  const contributionPaise = parseMoney(
    payload.contributionRupees,
    "contributionRupees",
    "Contribution per additional bill",
    false
  );
  const staffExpensePaise = parseMoney(
    payload.staffExpenseRupees,
    "staffExpenseRupees",
    "Additional staff expense",
    true
  );
  const extraExpensePaise =
    payload.extraExpenseRupees.trim().length === 0
      ? strict
        ? 0
        : null
      : parseMoney(payload.extraExpenseRupees, "extraExpenseRupees", "Additional expense", true);

  const replacedEditingSpendPaise =
    payload.replacedEditingSpendRupees.trim().length === 0
      ? null
      : parseMoney(
          payload.replacedEditingSpendRupees,
          "replacedEditingSpendRupees",
          "Replaced editing spend",
          true
        );

  let expectedRedemptions: number | null = null;
  if (payload.expectedRedemptions.trim().length === 0) {
    if (strict) fieldErrors.expectedRedemptions = "Expected redemptions is required before approval.";
  } else {
    const res = parseRedemptionCount(payload.expectedRedemptions, "Expected redemptions");
    if (!res.ok) fieldErrors.expectedRedemptions = res.error;
    else expectedRedemptions = res.count;
  }

  let computed: CampaignFinanceResult | null = null;
  if (
    rewardCostPaise !== null &&
    budgetCapPaise !== null &&
    expectedRedemptions !== null &&
    contributionPaise !== null &&
    staffExpensePaise !== null
  ) {
    computed = calculateCampaignFinance({
      selectedPackage: options.packageOverride ?? payload.selectedPackage,
      rewardCostPaise,
      budgetCapPaise,
      expectedRedemptions,
      contributionPaise,
      staffExpensePaise,
      extraExpensePaise: extraExpensePaise ?? 0,
      spentRewardPaise: options.spentRewardPaise ?? 0,
      reservedRewardPaise: options.reservedRewardPaise ?? 0,
      spentCount: options.spentCount ?? 0,
      reservedCount: options.reservedCount ?? 0,
      compareReplacedEditingSpend: replacedEditingSpendPaise !== null && replacedEditingSpendPaise > 0,
      replacedEditingSpendPaise: replacedEditingSpendPaise ?? 0,
    });
  }

  return {
    rewardCostPaise,
    budgetCapPaise,
    expectedRedemptions,
    contributionPaise,
    staffExpensePaise,
    extraExpensePaise,
    replacedEditingSpendPaise,
    fieldErrors,
    computed,
  };
}

export function validateScheduleForDraft(
  payload: CampaignDraftPayload,
  serverNow: Date,
  existingActiveDates?: readonly string[],
  requireFutureDate = false
) {
  return validateOfferSchedule(
    {
      periodStartDate: payload.periodStartDate,
      periodEndDate: payload.periodEndDate,
      weekday: payload.weekday,
      startTimeLocal: payload.startTimeLocal,
      endTimeLocal: payload.endTimeLocal,
      activeDates: payload.activeDates,
      comparisonDates: payload.comparisonDates,
    },
    serverNow,
    { existingActiveDates, requireFutureDate }
  );
}
