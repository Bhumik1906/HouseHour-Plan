import { describe, expect, it } from "vitest";
import { computeRoiEstimate } from "@/lib/roi-calculator";

describe("ROI & reward budget calculator (integer paise)", () => {
  it("matches the approved ₹2,299 / ₹2,549 / 24-order break-even scenario", () => {
    const res = computeRoiEstimate({
      expectedAdditionalOrders: 24,
      contributionPerOrderPaise: 11_000, // ₹110
      rewardCostPaise: 2_000, // ₹20
      expectedRedemptions: 40,
      serviceFeePaise: 149_900, // ₹1,499
      staffCostPaise: 25_000, // ₹250
    });

    expect(res.totalServiceCostPaise).toBe(149_900);
    expect(res.totalRewardCostPaise).toBe(80_000);
    expect(res.totalCampaignCostPaise).toBe(254_900); // ₹2,549
    expect(res.estimatedContributionPaise).toBe(264_000); // ₹2,640
    expect(res.breakEvenOrders).toBe(24);
    expect(res.estimatedNetContributionPaise).toBe(9_100); // +₹91
    expect(res.coversCosts).toBe(true);
  });

  it("reports negative net contribution honestly when orders fall short", () => {
    const res = computeRoiEstimate({
      expectedAdditionalOrders: 15,
      contributionPerOrderPaise: 11_000,
      rewardCostPaise: 2_000,
      expectedRedemptions: 40,
      serviceFeePaise: 149_900,
      staffCostPaise: 25_000,
    });

    expect(res.estimatedContributionPaise).toBe(165_000);
    expect(res.estimatedNetContributionPaise).toBe(-89_900); // -₹899
    expect(res.coversCosts).toBe(false);
    expect(res.breakEvenOrders).toBe(24);
  });

  it("handles zero contribution per order without dividing by zero", () => {
    const res = computeRoiEstimate({
      expectedAdditionalOrders: 10,
      contributionPerOrderPaise: 0,
      rewardCostPaise: 2_000,
      expectedRedemptions: 10,
      serviceFeePaise: 149_900,
      staffCostPaise: 0,
    });

    expect(res.breakEvenOrders).toBeNull();
    expect(res.totalCampaignCostPaise).toBe(169_900);
    expect(res.coversCosts).toBe(false);
  });
});
