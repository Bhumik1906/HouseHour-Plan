import { describe, expect, it } from "vitest";
import {
  calculateCampaignFinance,
  ceilDivInt,
  computeBudgetSnapshot,
  parseRedemptionCount,
  parseRupeesToPaise,
  releaseBudgetCommitment,
  reserveBudgetCommitment,
  settleBudgetCommitment,
  updateBudgetCap,
  type BudgetLedgerState,
} from "@/lib/finance";
import { generateEditorBrief } from "@/lib/editor-brief";

describe("Financial calculator — exact test oracles", () => {
  const base = {
    contributionPaise: 11_000, // ₹110
    rewardCostPaise: 2_000, // ₹20
    staffExpensePaise: 25_000, // ₹250
    budgetCapPaise: 120_000, // ₹1,200
    extraExpensePaise: 0,
  };

  it.each([
    { pkg: "automate" as const, uses: 12, total: 198_900, extra: 19 },
    { pkg: "automate" as const, uses: 20, total: 214_900, extra: 20 },
    { pkg: "automate" as const, uses: 40, total: 254_900, extra: 24 },
    { pkg: "automate" as const, uses: 60, total: 294_900, extra: 27 },
    { pkg: "campaign_partner" as const, uses: 40, total: 504_900, extra: 46 },
  ])(
    "matches oracle row: $pkg @ $uses uses -> $total paise, $extra orders",
    ({ pkg, uses, total, extra }) => {
      const res = calculateCampaignFinance({
        ...base,
        selectedPackage: pkg,
        expectedRedemptions: uses,
      });
      expect(res.projectedTotalPaise).toBe(total);
      expect(res.additionalOrdersNeeded).toBe(extra);
      expect(res.exceedsBudgetCap).toBe(false);
    }
  );

  it("produces exact guidance messages for Automate @ 40 and Campaign Partner @ 40", () => {
    const automate40 = calculateCampaignFinance({
      ...base,
      selectedPackage: "automate",
      expectedRedemptions: 40,
    });
    expect(automate40.volumeGuidanceMessage).toBe(
      "At least 24 of 40 orders would need to be extra."
    );
    expect(automate40.requiresEconomicAcknowledgement).toBe(false);

    const partner40 = calculateCampaignFinance({
      ...base,
      selectedPackage: "campaign_partner",
      expectedRedemptions: 40,
    });
    expect(partner40.shortfallPaise).toBe(64_900); // ₹649
    expect(partner40.volumeGuidanceMessage).toBe(
      "Even if all 40 orders were extra, you would still be ₹649 short."
    );
    expect(partner40.requiresEconomicAcknowledgement).toBe(true);
  });

  it("handles zero uses, exact divisibility, 1-paisa rounding boundary, optional costs, and editing comparison", () => {
    const zeroUses = calculateCampaignFinance({
      ...base,
      selectedPackage: "automate",
      expectedRedemptions: 0,
    });
    expect(zeroUses.projectedTotalPaise).toBe(174_900); // ₹1,499 + ₹250
    expect(zeroUses.additionalOrdersNeeded).toBe(16);

    // Exact divisibility & 1-paisa rounding boundary
    expect(ceilDivInt(22_000, 11_000)).toBe(2);
    expect(ceilDivInt(22_001, 11_000)).toBe(3);

    const withExtras = calculateCampaignFinance({
      ...base,
      selectedPackage: "campaign_partner",
      expectedRedemptions: 40,
      extraExpensePaise: 50_000,
      compareReplacedEditingSpend: true,
      replacedEditingSpendPaise: 250_000,
    });
    expect(withExtras.projectedTotalPaise).toBe(554_900); // full price preserved
    expect(withExtras.editingComparison?.effectiveIncrementalTotalPaise).toBe(304_900);
  });

  it("keeps existing commitments at original unit cost without repricing or double-counting", () => {
    // 40 spent @ ₹20 (₹800) + 15 reserved @ ₹20 (₹300) = ₹1,100 committed, ₹100 available
    // New proposed unit cost = ₹25 for 4 further rewards (₹100)
    const revised = calculateCampaignFinance({
      selectedPackage: "automate",
      budgetCapPaise: 120_000,
      rewardCostPaise: 2_500, // ₹25 new unit cost
      expectedRedemptions: 4, // further forecast
      contributionPaise: 11_000,
      staffExpensePaise: 25_000,
      extraExpensePaise: 0,
      spentRewardPaise: 80_000,
      reservedRewardPaise: 30_000,
      spentCount: 40,
      reservedCount: 15,
    });
    expect(revised.availableRewardBudgetPaise).toBe(10_000); // ₹100
    expect(revised.maxFurtherRewards).toBe(4); // floor(100 / 25)
    expect(revised.projectedRewardCostPaise).toBe(120_000); // 800 + 300 + (4 * 25)
    expect(revised.exceedsBudgetCap).toBe(false);
  });

  it("strictly validates rupee strings and redemption counts", () => {
    expect(parseRupeesToPaise("1499.50")).toEqual({ ok: true, paise: 149_950 });
    expect(parseRupeesToPaise("10.123").ok).toBe(false);
    expect(parseRupeesToPaise("-5").ok).toBe(false);
    expect(parseRupeesToPaise("0", { allowZero: false }).ok).toBe(false);
    expect(parseRupeesToPaise("").ok).toBe(false);
    expect(parseRupeesToPaise("NaN").ok).toBe(false);
    expect(parseRupeesToPaise("9999999999").ok).toBe(false);
    expect(parseRedemptionCount("4.5").ok).toBe(false);
    expect(parseRedemptionCount("-1").ok).toBe(false);
    expect(parseRedemptionCount("40")).toEqual({ ok: true, count: 40 });
  });
});

describe("Budget protection rules (isolated domain ledger)", () => {
  it("enforces 40 spent + 15 reserved @ ₹20 = ₹800/₹300/₹100, allows 5 more, rejects 6th, settles & releases once", () => {
    let state: BudgetLedgerState = {
      capPaise: 120_000,
      commitments: [
        ...Array.from({ length: 40 }, (_, i) => ({
          id: `s-${i}`,
          rewardCostPaise: 2_000,
          status: "spent" as const,
        })),
        ...Array.from({ length: 15 }, (_, i) => ({
          id: `r-${i}`,
          rewardCostPaise: 2_000,
          status: "reserved" as const,
        })),
      ],
    };

    expect(computeBudgetSnapshot(state)).toEqual({
      capPaise: 120_000,
      spentPaise: 80_000,
      reservedPaise: 30_000,
      availablePaise: 10_000,
    });

    // Cap ₹1,099 fails against ₹1,100 committed; ₹1,100 leaves ₹0
    expect(updateBudgetCap(state, 109_900).ok).toBe(false);
    const exactCap = updateBudgetCap(state, 110_000);
    expect(exactCap.ok).toBe(true);
    if (exactCap.ok) {
      expect(computeBudgetSnapshot(exactCap.state).availablePaise).toBe(0);
    }

    // Reserve 5 further ₹20 rewards -> OK; 6th -> FAIL
    for (let i = 1; i <= 5; i++) {
      const r = reserveBudgetCommitment(state, `new-${i}`, 2_000);
      expect(r.ok).toBe(true);
      if (r.ok) state = r.state;
    }
    expect(reserveBudgetCommitment(state, "new-6", 2_000).ok).toBe(false);

    // Settling one reservation leaves available unchanged
    const beforeSettle = computeBudgetSnapshot(state).availablePaise;
    const settled = settleBudgetCommitment(state, "r-0");
    expect(settled.ok).toBe(true);
    if (settled.ok) state = settled.state;
    expect(computeBudgetSnapshot(state).availablePaise).toBe(beforeSettle);

    // Releasing an expired reservation restores its original amount ONCE
    const rel1 = releaseBudgetCommitment(state, "r-1");
    expect(rel1.ok).toBe(true);
    if (rel1.ok) state = rel1.state;
    expect(computeBudgetSnapshot(state).availablePaise).toBe(2_000);
    const rel2 = releaseBudgetCommitment(state, "r-1");
    expect(rel2.ok).toBe(true);
    if (rel2.ok) state = rel2.state;
    expect(computeBudgetSnapshot(state).availablePaise).toBe(2_000);
  });
});

describe("Editor brief generator privacy & status stamps", () => {
  it("stamps drafts, flags paused assets, and excludes private financials", () => {
    const draftBrief = generateEditorBrief({
      outletName: "Alkapuri Roast House",
      campaignName: "Wednesday Return Offer",
      campaignStatus: "draft",
      versionNumber: 1,
      versionState: "draft",
      approvedAt: null,
      qualifyingPurchase: "Buy 2 cold coffees",
      rewardItem: "1 mini brownie",
      guestTerms: "Paid visit first.",
      periodStartDate: "2027-01-04",
      periodEndDate: "2027-02-02",
      startTimeLocal: "14:00",
      endTimeLocal: "17:00",
      activeDates: ["2027-01-06"],
      comparisonDates: ["2027-01-13"],
    });
    expect(draftBrief.isDraft).toBe(true);
    expect(draftBrief.headlineBanner).toContain("DRAFT — DO NOT PUBLISH");
    expect(draftBrief.markdownText).not.toMatch(/₹|budget_cap|reward_cost|contribution_paise/i);

    const pausedBrief = generateEditorBrief({
      outletName: "Alkapuri Roast House",
      campaignName: "Wednesday Return Offer",
      campaignStatus: "paused",
      versionNumber: 1,
      versionState: "approved",
      approvedAt: "2027-01-04T06:00:00Z",
      qualifyingPurchase: "Buy 2 cold coffees",
      rewardItem: "1 mini brownie",
      guestTerms: "",
      periodStartDate: "2027-01-04",
      periodEndDate: "2027-02-02",
      startTimeLocal: "14:00",
      endTimeLocal: "17:00",
      activeDates: ["2027-01-06"],
      comparisonDates: [],
    });
    expect(pausedBrief.requiresReview).toBe(true);
    expect(pausedBrief.headlineBanner).toContain("PAUSED");
  });
});
