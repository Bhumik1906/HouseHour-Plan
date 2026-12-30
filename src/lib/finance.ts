/**
 * Single tested financial calculation & budget safeguard module for HouseHour Phase 2.
 *
 * CRITICAL INVARIANTS:
 * - ALL money values are stored and calculated as integer paise (INR * 100).
 * - ZERO floating-point math for money arithmetic.
 * - Never silently coerce missing values to zero.
 * - Estimates/projections NEVER reserve funds or alter recorded commitments.
 * - Existing commitments retain their original unit costs and are never repriced or double-counted.
 */

import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
  type PlanSlug,
} from "./pricing";

export type EntitledPlan = PlanSlug | "unconfirmed";

export const PACKAGE_FEES_PAISE: Record<PlanSlug, number> = {
  automate: AUTOMATE_PRICE_PAISE, // ₹1,499 -> 149900
  studio: STUDIO_PRICE_PAISE, // ₹2,500 -> 250000
  campaign_partner: CAMPAIGN_PARTNER_PRICE_PAISE, // ₹3,999 -> 399900
};

const MAX_SAFE_PAISE = 10_000_000_000; // ₹10 crore upper guard against overflow

/**
 * Strictly parse a rupee input string into integer paise (up to 2 decimal places).
 * Rejects malformed, negative, non-finite, overflowing, over-precise, or blank strings.
 */
export function parseRupeesToPaise(
  raw: string | number | null | undefined,
  options?: { allowZero?: boolean; fieldLabel?: string }
): { ok: true; paise: number } | { ok: false; error: string } {
  const label = options?.fieldLabel ?? "Amount";
  const allowZero = options?.allowZero ?? false;

  if (raw === null || raw === undefined) {
    return { ok: false, error: `${label} is required.` };
  }

  const str = String(raw).trim().replace(/₹/g, "").replace(/,/g, "");
  if (str.length === 0) {
    return { ok: false, error: `${label} is required.` };
  }

  if (str.startsWith("-")) {
    return { ok: false, error: `${label} cannot be negative.` };
  }

  if (!/^\d+(?:\.\d+)?$/.test(str)) {
    return { ok: false, error: `${label} must be a valid number in rupees.` };
  }

  const [wholePart = "0", fracPart = ""] = str.split(".");
  if (fracPart.length > 2) {
    return {
      ok: false,
      error: `${label} supports at most two decimal places (paise).`,
    };
  }

  const whole = Number(wholePart);
  const frac = Number(fracPart.padEnd(2, "0"));
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(frac)) {
    return { ok: false, error: `${label} is too large.` };
  }

  const paise = whole * 100 + frac;
  if (!Number.isSafeInteger(paise) || paise > MAX_SAFE_PAISE) {
    return { ok: false, error: `${label} exceeds the supported maximum.` };
  }

  if (!allowZero && paise === 0) {
    return { ok: false, error: `${label} must be greater than zero.` };
  }

  return { ok: true, paise };
}

/** Strictly parse a non-negative integer redemption count (rejects fractions, negatives, blanks). */
export function parseRedemptionCount(
  raw: string | number | null | undefined,
  fieldLabel = "Expected redemptions"
): { ok: true; count: number } | { ok: false; error: string } {
  if (raw === null || raw === undefined) {
    return { ok: false, error: `${fieldLabel} is required.` };
  }
  const str = String(raw).trim().replace(/,/g, "");
  if (!/^\d+$/.test(str)) {
    return {
      ok: false,
      error: `${fieldLabel} must be a whole number (0 or higher).`,
    };
  }
  const count = Number(str);
  if (!Number.isSafeInteger(count) || count > 100_000) {
    return { ok: false, error: `${fieldLabel} is out of range.` };
  }
  return { ok: true, count };
}

/** Integer ceiling division: ceil(numerator / denominator) for non-negative numerator, positive denominator. */
export function ceilDivInt(numerator: number, denominator: number): number {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new Error("ceilDivInt requires integer inputs.");
  }
  if (denominator <= 0) {
    throw new Error("ceilDivInt denominator must be strictly positive.");
  }
  if (numerator <= 0) return 0;
  return Math.floor((numerator + denominator - 1) / denominator);
}

/** Integer floor division: floor(numerator / denominator) for non-negative numerator, positive denominator. */
export function floorDivInt(numerator: number, denominator: number): number {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new Error("floorDivInt requires integer inputs.");
  }
  if (denominator <= 0) {
    throw new Error("floorDivInt denominator must be strictly positive.");
  }
  if (numerator <= 0) return 0;
  return Math.floor(numerator / denominator);
}

export interface CampaignFinanceInputs {
  selectedPackage: PlanSlug;
  rewardCostPaise: number; // > 0
  budgetCapPaise: number; // >= 0
  expectedRedemptions: number; // integer >= 0 (for fresh campaigns: whole-period; for revised: further forecast)
  contributionPaise: number; // > 0 (before reward cost)
  staffExpensePaise: number; // >= 0
  extraExpensePaise: number; // >= 0
  // Existing commitments (kept strictly at their ORIGINAL recorded values; never repriced!)
  spentRewardPaise?: number; // >= 0
  reservedRewardPaise?: number; // >= 0
  spentCount?: number; // integer >= 0
  reservedCount?: number; // integer >= 0
  // Optional separate editing replacement comparison (DEFAULT OFF)
  compareReplacedEditingSpend?: boolean;
  replacedEditingSpendPaise?: number; // >= 0
}

export interface CampaignFinanceResult {
  packageFeePaise: number;
  budgetCapPaise: number;
  spentRewardPaise: number;
  reservedRewardPaise: number;
  availableRewardBudgetPaise: number;
  maxFurtherRewards: number;
  furtherForecastCount: number;
  totalForecastCount: number;
  projectedRewardCostPaise: number; // committed original + further forecast at proposed unit cost
  projectedTotalPaise: number;
  recordedCostScenarioPaise: number; // fee + staff + redeemed reward cost + extras
  additionalOrdersNeeded: number;
  bestCaseNetPaise: number; // totalForecastCount * contribution - projectedTotal
  shortfallPaise: number; // positive when bestCaseNetPaise < 0
  exceedsBudgetCap: boolean;
  exceedsExpectedVolume: boolean;
  requiresEconomicAcknowledgement: boolean;
  warningMessages: string[];
  volumeGuidanceMessage: string;
  // Optional comparison (strictly separate, never alters actual package price or totals)
  editingComparison: {
    enabled: boolean;
    replacedEditingSpendPaise: number;
    effectiveIncrementalTotalPaise: number;
    effectiveOrdersNeeded: number;
  } | null;
}

export function calculateCampaignFinance(
  input: CampaignFinanceInputs
): CampaignFinanceResult {
  if (!Number.isInteger(input.rewardCostPaise) || input.rewardCostPaise <= 0) {
    throw new Error("Reward cost per redemption must be a positive integer in paise.");
  }
  if (!Number.isInteger(input.contributionPaise) || input.contributionPaise <= 0) {
    throw new Error("Contribution per additional qualifying bill must be positive integer paise.");
  }
  if (!Number.isInteger(input.budgetCapPaise) || input.budgetCapPaise < 0) {
    throw new Error("Budget cap must be a non-negative integer in paise.");
  }
  if (!Number.isInteger(input.expectedRedemptions) || input.expectedRedemptions < 0) {
    throw new Error("Expected redemptions must be a non-negative integer.");
  }
  if (!Number.isInteger(input.staffExpensePaise) || input.staffExpensePaise < 0) {
    throw new Error("Additional staff expense must be a non-negative integer in paise.");
  }
  if (!Number.isInteger(input.extraExpensePaise) || input.extraExpensePaise < 0) {
    throw new Error("Optional additional expense must be a non-negative integer in paise.");
  }

  const packageFeePaise = PACKAGE_FEES_PAISE[input.selectedPackage];
  const spentRewardPaise = input.spentRewardPaise ?? 0;
  const reservedRewardPaise = input.reservedRewardPaise ?? 0;
  const spentCount = input.spentCount ?? 0;
  const reservedCount = input.reservedCount ?? 0;

  // Available reward budget = cap - outstanding reserved - spent
  const availableRewardBudgetPaise =
    input.budgetCapPaise - reservedRewardPaise - spentRewardPaise;

  // Maximum further rewards = floor(available / proposed unit cost)
  const maxFurtherRewards = floorDivInt(
    Math.max(0, availableRewardBudgetPaise),
    input.rewardCostPaise
  );

  // For revised forecasts, keep old commitments at original values, price ONLY further forecast at new unit cost.
  const committedRewardPaise = spentRewardPaise + reservedRewardPaise;
  const furtherForecastCount = input.expectedRedemptions;
  const furtherForecastRewardPaise = furtherForecastCount * input.rewardCostPaise;
  const projectedRewardCostPaise = committedRewardPaise + furtherForecastRewardPaise;
  const totalForecastCount = spentCount + reservedCount + furtherForecastCount;

  // Projected total = fee + staff + projected reward cost + extras
  const projectedTotalPaise =
    packageFeePaise +
    input.staffExpensePaise +
    projectedRewardCostPaise +
    input.extraExpensePaise;

  // Recorded cost scenario = fee + staff + redeemed reward cost + extras
  const recordedCostScenarioPaise =
    packageFeePaise +
    input.staffExpensePaise +
    spentRewardPaise +
    input.extraExpensePaise;

  // Additional orders needed = ceil(total cost / contribution)
  const additionalOrdersNeeded = ceilDivInt(
    projectedTotalPaise,
    input.contributionPaise
  );

  // Best case from those bills alone = total forecast uses * contribution - projected total
  const bestCaseNetPaise =
    totalForecastCount * input.contributionPaise - projectedTotalPaise;
  const shortfallPaise = bestCaseNetPaise < 0 ? Math.abs(bestCaseNetPaise) : 0;

  const exceedsBudgetCap =
    availableRewardBudgetPaise < 0 ||
    furtherForecastRewardPaise > availableRewardBudgetPaise;
  const exceedsExpectedVolume =
    totalForecastCount > 0 && additionalOrdersNeeded > totalForecastCount;

  const warningMessages: string[] = [];
  if (exceedsBudgetCap) {
    warningMessages.push(
      `Forecast reward cost (${formatPaiseToINR(furtherForecastRewardPaise)}) exceeds the available reward budget (${formatPaiseToINR(Math.max(0, availableRewardBudgetPaise))}). Lower expected redemptions, reduce reward cost, or raise the budget cap before approving.`
    );
  }

  let volumeGuidanceMessage: string;
  if (totalForecastCount === 0) {
    volumeGuidanceMessage =
      `With 0 expected uses, you still cover fixed fees of ${formatPaiseToINR(projectedTotalPaise)} (${additionalOrdersNeeded} extra orders needed at ${formatPaiseToINR(input.contributionPaise)} each).`;
  } else if (exceedsExpectedVolume) {
    volumeGuidanceMessage = `Even if all ${totalForecastCount} orders were extra, you would still be ${formatPaiseToINR(shortfallPaise)} short.`;
    warningMessages.push(
      `${volumeGuidanceMessage} Consider lowering costs, choosing Automate instead of Campaign Partner, or increasing expected volume only if backed by evidence.`
    );
  } else {
    volumeGuidanceMessage = `At least ${additionalOrdersNeeded} of ${totalForecastCount} orders would need to be extra.`;
  }

  const editingComparison =
    input.compareReplacedEditingSpend && (input.replacedEditingSpendPaise ?? 0) > 0
      ? (() => {
          const replaced = input.replacedEditingSpendPaise ?? 0;
          const incrementalTotal = Math.max(0, projectedTotalPaise - replaced);
          return {
            enabled: true,
            replacedEditingSpendPaise: replaced,
            effectiveIncrementalTotalPaise: incrementalTotal,
            effectiveOrdersNeeded: ceilDivInt(
              incrementalTotal,
              input.contributionPaise
            ),
          };
        })()
      : null;

  return {
    packageFeePaise,
    budgetCapPaise: input.budgetCapPaise,
    spentRewardPaise,
    reservedRewardPaise,
    availableRewardBudgetPaise,
    maxFurtherRewards,
    furtherForecastCount,
    totalForecastCount,
    projectedRewardCostPaise,
    projectedTotalPaise,
    recordedCostScenarioPaise,
    additionalOrdersNeeded,
    bestCaseNetPaise,
    shortfallPaise,
    exceedsBudgetCap,
    exceedsExpectedVolume,
    requiresEconomicAcknowledgement: !exceedsBudgetCap && exceedsExpectedVolume,
    warningMessages,
    volumeGuidanceMessage,
    editingComparison,
  };
}

// ---------------------------------------------------------------------------
// Budget protection domain ledger (used for Phase 2 unit/concurrency tests)
// ---------------------------------------------------------------------------

export interface BudgetCommitment {
  id: string;
  rewardCostPaise: number; // original committed unit cost (immutable)
  status: "reserved" | "spent" | "released";
}

export interface BudgetLedgerState {
  capPaise: number;
  commitments: BudgetCommitment[];
}

export function computeBudgetSnapshot(state: BudgetLedgerState): {
  capPaise: number;
  spentPaise: number;
  reservedPaise: number;
  availablePaise: number;
} {
  let spentPaise = 0;
  let reservedPaise = 0;
  for (const c of state.commitments) {
    if (c.status === "spent") spentPaise += c.rewardCostPaise;
    else if (c.status === "reserved") reservedPaise += c.rewardCostPaise;
  }
  return {
    capPaise: state.capPaise,
    spentPaise,
    reservedPaise,
    availablePaise: state.capPaise - spentPaise - reservedPaise,
  };
}

export function reserveBudgetCommitment(
  state: BudgetLedgerState,
  id: string,
  rewardCostPaise: number
): { ok: true; state: BudgetLedgerState } | { ok: false; error: string } {
  if (state.commitments.some((c) => c.id === id)) {
    return { ok: true, state }; // idempotent retry
  }
  const snap = computeBudgetSnapshot(state);
  if (rewardCostPaise <= 0 || !Number.isInteger(rewardCostPaise)) {
    return { ok: false, error: "Invalid reward cost." };
  }
  if (rewardCostPaise > snap.availablePaise) {
    return { ok: false, error: "insufficient_available_budget" };
  }
  return {
    ok: true,
    state: {
      ...state,
      commitments: [
        ...state.commitments,
        { id, rewardCostPaise, status: "reserved" },
      ],
    },
  };
}

export function settleBudgetCommitment(
  state: BudgetLedgerState,
  id: string
): { ok: true; state: BudgetLedgerState } | { ok: false; error: string } {
  const existing = state.commitments.find((c) => c.id === id);
  if (!existing) return { ok: false, error: "commitment_not_found" };
  if (existing.status === "spent") return { ok: true, state }; // idempotent
  if (existing.status === "released") {
    return { ok: false, error: "cannot_settle_released_commitment" };
  }
  return {
    ok: true,
    state: {
      ...state,
      commitments: state.commitments.map((c) =>
        c.id === id ? { ...c, status: "spent" } : c
      ),
    },
  };
}

export function releaseBudgetCommitment(
  state: BudgetLedgerState,
  id: string
): { ok: true; state: BudgetLedgerState } | { ok: false; error: string } {
  const existing = state.commitments.find((c) => c.id === id);
  if (!existing) return { ok: false, error: "commitment_not_found" };
  if (existing.status === "released") return { ok: true, state }; // restores once only!
  if (existing.status === "spent") {
    return { ok: false, error: "cannot_release_spent_commitment" };
  }
  return {
    ok: true,
    state: {
      ...state,
      commitments: state.commitments.map((c) =>
        c.id === id ? { ...c, status: "released" } : c
      ),
    },
  };
}

export function updateBudgetCap(
  state: BudgetLedgerState,
  newCapPaise: number
): { ok: true; state: BudgetLedgerState } | { ok: false; error: string } {
  if (!Number.isInteger(newCapPaise) || newCapPaise < 0) {
    return { ok: false, error: "invalid_budget_cap" };
  }
  const snap = computeBudgetSnapshot(state);
  if (newCapPaise < snap.spentPaise + snap.reservedPaise) {
    return { ok: false, error: "cap_below_commitments" };
  }
  return { ok: true, state: { ...state, capPaise: newCapPaise } };
}
