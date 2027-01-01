import { ceilDivInt } from "@/lib/finance";

export interface RoiCalculatorInput {
  expectedAdditionalOrders: number; // integer >= 0
  contributionPerOrderPaise: number; // integer >= 0 (before reward cost)
  rewardCostPaise: number; // integer >= 0
  expectedRedemptions: number; // integer >= 0
  serviceFeePaise: number; // integer >= 0
  staffCostPaise: number; // integer >= 0
}

export interface RoiCalculatorOutput {
  totalRewardCostPaise: number;
  totalServiceCostPaise: number;
  totalCampaignCostPaise: number;
  estimatedContributionPaise: number;
  breakEvenOrders: number | null; // null when contribution per order is 0
  estimatedNetContributionPaise: number;
  coversCosts: boolean;
}

/**
 * Pure integer-paise ROI & reward-budget estimator.
 * Never mutates budgets, never implies guaranteed incremental demand.
 */
export function computeRoiEstimate(input: RoiCalculatorInput): RoiCalculatorOutput {
  const safeOrders = Math.max(0, Math.round(input.expectedAdditionalOrders));
  const safeContrib = Math.max(0, Math.round(input.contributionPerOrderPaise));
  const safeReward = Math.max(0, Math.round(input.rewardCostPaise));
  const safeRedemptions = Math.max(0, Math.round(input.expectedRedemptions));
  const safeService = Math.max(0, Math.round(input.serviceFeePaise));
  const safeStaff = Math.max(0, Math.round(input.staffCostPaise));

  const totalRewardCostPaise = safeReward * safeRedemptions;
  const totalServiceCostPaise = safeService;
  const totalCampaignCostPaise = totalServiceCostPaise + totalRewardCostPaise + safeStaff;
  const estimatedContributionPaise = safeOrders * safeContrib;
  const breakEvenOrders =
    safeContrib > 0 ? ceilDivInt(totalCampaignCostPaise, safeContrib) : null;
  const estimatedNetContributionPaise = estimatedContributionPaise - totalCampaignCostPaise;

  return {
    totalRewardCostPaise,
    totalServiceCostPaise,
    totalCampaignCostPaise,
    estimatedContributionPaise,
    breakEvenOrders,
    estimatedNetContributionPaise,
    coversCosts: estimatedNetContributionPaise >= 0,
  };
}
