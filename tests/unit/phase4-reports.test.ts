import { describe, expect, it } from "vitest";
import {
  buildWeeklyReport,
  getLatestCompletedWeek,
  getWeekBoundsFromMonday,
  type PassRecordForReport,
} from "@/lib/reports";
import { evaluateBillComparison } from "@/lib/bill-comparison";

function makePass(overrides: Partial<PassRecordForReport> & { id: string }): PassRecordForReport {
  return {
    fundingPeriodId: "fp-jan",
    approvedVersionId: "v1",
    returnDate: "2027-01-13",
    startTimeLocal: "14:00",
    endTimeLocal: "17:00",
    rewardCostPaise: 2_000, // ₹20
    claimedAtIso: "2027-01-09T09:00:00+05:30",
    redeemedAtIso: null,
    effectiveExpiryAtIso: "2027-01-13T17:00:00+05:30",
    status: "active",
    ...overrides,
  };
}

describe("Fixture A — 11–17 January 2027 IST (period 1–30 Jan)", () => {
  const week = getWeekBoundsFromMonday("2027-01-11");

  // 34 prior redemptions before 11 Jan
  const priorRedeemed: PassRecordForReport[] = Array.from({ length: 34 }, (_, i) =>
    makePass({
      id: `prior-${i}`,
      returnDate: "2027-01-06",
      claimedAtIso: "2027-01-02T10:00:00+05:30",
      redeemedAtIso: "2027-01-06T15:00:00+05:30",
      effectiveExpiryAtIso: "2027-01-06T17:00:00+05:30",
      status: "used",
    })
  );

  // 10 opening outstanding due Wed 13 Jan: 6 redeemed, 4 expired
  const openingRedeemed: PassRecordForReport[] = Array.from({ length: 6 }, (_, i) =>
    makePass({
      id: `open-red-${i}`,
      returnDate: "2027-01-13",
      claimedAtIso: "2027-01-09T11:00:00+05:30",
      redeemedAtIso: "2027-01-13T14:30:00+05:30",
      effectiveExpiryAtIso: "2027-01-13T17:00:00+05:30",
      status: "used",
    })
  );
  const openingExpired: PassRecordForReport[] = Array.from({ length: 4 }, (_, i) =>
    makePass({
      id: `open-exp-${i}`,
      returnDate: "2027-01-13",
      claimedAtIso: "2027-01-09T12:00:00+05:30",
      redeemedAtIso: null,
      effectiveExpiryAtIso: "2027-01-13T17:00:00+05:30",
      status: "expired",
    })
  );

  // 15 newly issued passes during 11–17 Jan for Wed 20 Jan (still outstanding at cutoff)
  const newlyIssued: PassRecordForReport[] = Array.from({ length: 15 }, (_, i) =>
    makePass({
      id: `new-${i}`,
      returnDate: "2027-01-20",
      claimedAtIso: "2027-01-14T15:00:00+05:30",
      redeemedAtIso: null,
      effectiveExpiryAtIso: "2027-01-20T17:00:00+05:30",
      status: "active",
    })
  );

  const passes = [...priorRedeemed, ...openingRedeemed, ...openingExpired, ...newlyIssued];

  it("matches exact Fixture A weekly & Automate period totals", () => {
    const rep = buildWeeklyReport({
      outletCreatedAtIso: "2026-12-20T00:00:00+05:30",
      week,
      passes,
      corrections: [],
      fundingPeriods: [
        {
          id: "fp-jan",
          startDate: "2027-01-01",
          endDate: "2027-01-30",
          selectedPackage: "automate",
          budgetCapPaise: 120_000, // ₹1,200
          staffExpensePaise: 25_000, // ₹250
          extraExpensePaise: 0,
          contributionPaise: 11_000, // ₹110
          unitCostPaise: 2_000, // ₹20
        },
      ],
      billObservations: [],
    });

    expect(rep.reconciliationOk).toBe(true);
    expect(rep.status).toBe("generated");
    expect(rep.openingOutstanding).toBe(10);
    expect(rep.issuedCount).toBe(15);
    expect(rep.redeemedCount).toBe(6);
    expect(rep.expiredCount).toBe(4);
    expect(rep.correctionNetOutstanding).toBe(0);
    expect(rep.closingOutstanding).toBe(15);
    expect(rep.weeklyRewardSpendPaise).toBe(12_000); // ₹120

    // Cohort strictly separated from weekly redemptions
    expect(rep.cohortIssuedCount).toBe(15);
    expect(rep.cohortRedeemedCount).toBe(0);
    expect(rep.hasIncompleteCohort).toBe(true);

    // Period totals: 40 redeemed, ₹800 spent, ₹300 reserved, ₹100 available, 5 more fit
    const fp = rep.periodSummaries[0]!;
    expect(fp.redemptionsCount).toBe(40);
    expect(fp.spentPaise).toBe(80_000);
    expect(fp.reservedPaise).toBe(30_000);
    expect(fp.availablePaise).toBe(10_000);
    expect(fp.capacityRemaining).toBe(5);

    // Automate economics: ₹2,549 -> 24; if reserved used ₹2,849 -> 26
    expect(fp.periodCostAtRecordedUsePaise).toBe(254_900);
    expect(fp.breakEvenRecordedOrders).toBe(24);
    expect(fp.periodCostIfReservedUsedPaise).toBe(284_900);
    expect(fp.breakEvenIfReservedUsedOrders).toBe(26);
    expect(rep.takeawayText).toContain("6 passes were used this week.");
    expect(rep.takeawayText).toContain("₹100 left for 5 more rewards");
  });

  it("matches exact Campaign Partner Fixture A economics & ₹649 shortfall condition", () => {
    const rep = buildWeeklyReport({
      outletCreatedAtIso: "2026-12-20T00:00:00+05:30",
      week,
      passes,
      corrections: [],
      fundingPeriods: [
        {
          id: "fp-jan",
          startDate: "2027-01-01",
          endDate: "2027-01-30",
          selectedPackage: "campaign_partner",
          budgetCapPaise: 120_000,
          staffExpensePaise: 25_000,
          extraExpensePaise: 0,
          contributionPaise: 11_000,
          unitCostPaise: 2_000,
        },
      ],
      billObservations: [],
    });

    const fp = rep.periodSummaries[0]!;
    expect(fp.periodCostAtRecordedUsePaise).toBe(504_900); // ₹5,049
    expect(fp.breakEvenRecordedOrders).toBe(46);
    expect(fp.periodCostIfReservedUsedPaise).toBe(534_900); // ₹5,349
    expect(fp.breakEvenIfReservedUsedOrders).toBe(49);
    expect(fp.shortfallAtCurrentRedemptionsPaise).toBe(64_900); // ₹649
    expect(fp.shortfallExplanation).toContain("not an observed loss");
  });
});

describe("Fixture B — matched-window comparison, time shifting & uncertainty", () => {
  it("computes +6 bills (+20%) and flags possible time shifting when whole-day is flat", () => {
    const res = evaluateBillComparison([
      { windowDate: "2027-01-06", windowKind: "offer", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 34, wholeDayBills: 102, exclusionReason: null },
      { windowDate: "2027-01-13", windowKind: "offer", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 38, wholeDayBills: 98, exclusionReason: null },
      { windowDate: "2027-01-20", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 28, wholeDayBills: 101, exclusionReason: null },
      { windowDate: "2027-01-27", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 32, wholeDayBills: 99, exclusionReason: null },
    ]);

    expect(res.status).toBe("comparable");
    expect(res.offerAvgBills).toBe(36);
    expect(res.comparisonAvgBills).toBe(30);
    expect(res.observedDiffBills).toBe(6);
    expect(res.observedDiffPct).toBe(20);
    expect(res.offerAvgWholeDay).toBe(100);
    expect(res.comparisonAvgWholeDay).toBe(100);
    expect(res.possibleTimeShifting).toBe(true);
  });

  it("returns Insufficient evidence with <2 matched pairs, excludes missing/holiday/unequal/disputed", () => {
    const res = evaluateBillComparison(
      [
        { windowDate: "2027-01-06", windowKind: "offer", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 34, wholeDayBills: null, exclusionReason: null },
        { windowDate: "2027-01-13", windowKind: "offer", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: null, wholeDayBills: null, exclusionReason: null },
        { windowDate: "2027-01-20", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 0, wholeDayBills: null, exclusionReason: null },
        { windowDate: "2027-01-27", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 120, windowBills: 10, wholeDayBills: null, exclusionReason: null },
        { windowDate: "2027-02-03", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 20, wholeDayBills: null, exclusionReason: "holiday" },
      ],
      { expectedDurationMinutes: 180 }
    );

    expect(res.status).toBe("insufficient_evidence");
    expect(res.matchedPairCount).toBe(1);
    expect(res.excluded).toHaveLength(3);
  });

  it("never divides by zero when comparison average is confirmed 0", () => {
    const res = evaluateBillComparison([
      { windowDate: "2027-01-06", windowKind: "offer", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 10, wholeDayBills: null, exclusionReason: null },
      { windowDate: "2027-01-13", windowKind: "offer", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 12, wholeDayBills: null, exclusionReason: null },
      { windowDate: "2027-01-20", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 0, wholeDayBills: null, exclusionReason: null },
      { windowDate: "2027-01-27", windowKind: "comparison", startTimeLocal: "14:00", endTimeLocal: "17:00", durationMinutes: 180, windowBills: 0, wholeDayBills: null, exclusionReason: null },
    ]);
    expect(res.status).toBe("comparable");
    expect(res.observedDiffPct).toBeNull();
  });
});

describe("Fixture C — clock boundaries, corrections, empty & cross-period weeks", () => {
  it("computes latest completed Monday-Sunday IST week accurately", () => {
    // Mon 18 Jan 2027 08:00 IST = 02:30 UTC
    const w = getLatestCompletedWeek(new Date("2027-01-18T02:30:00Z"));
    expect(w.weekStartDate).toBe("2027-01-11");
    expect(w.weekEndDate).toBe("2027-01-17");
    expect(w.cutoffAtIso).toBe("2027-01-18T00:00:00+05:30");
  });

  it("handles exact Monday midnight and Sunday 23:59:59 IST boundaries", () => {
    const week = getWeekBoundsFromMonday("2027-01-11");
    const passes = [
      makePass({ id: "sun-before", claimedAtIso: "2027-01-17T23:59:59+05:30", returnDate: "2027-01-20", effectiveExpiryAtIso: "2027-01-20T17:00:00+05:30" }),
      makePass({ id: "mon-exact", claimedAtIso: "2027-01-18T00:00:00+05:30", returnDate: "2027-01-20", effectiveExpiryAtIso: "2027-01-20T17:00:00+05:30" }),
    ];
    const rep = buildWeeklyReport({
      outletCreatedAtIso: "2027-01-01T00:00:00+05:30",
      week,
      passes,
      corrections: [],
      fundingPeriods: [],
      billObservations: [],
    });
    expect(rep.issuedCount).toBe(1);
    expect(rep.closingOutstanding).toBe(1);
  });

  it("keeps no-activity outlet clean and splits cross-period weeks without double fees", () => {
    const week = getWeekBoundsFromMonday("2027-01-25");
    const empty = buildWeeklyReport({
      outletCreatedAtIso: "2027-01-01T00:00:00+05:30",
      week,
      passes: [],
      corrections: [],
      fundingPeriods: [],
      billObservations: [],
    });
    expect(empty.status).toBe("no_activity");
    expect(empty.reconciliationOk).toBe(true);

    const cross = buildWeeklyReport({
      outletCreatedAtIso: "2027-01-01T00:00:00+05:30",
      week,
      passes: [
        makePass({ id: "p1", fundingPeriodId: "fp-1", rewardCostPaise: 2_000, claimedAtIso: "2027-01-26T10:00:00+05:30", returnDate: "2027-01-27", effectiveExpiryAtIso: "2027-01-27T17:00:00+05:30", redeemedAtIso: "2027-01-27T15:00:00+05:30" }),
        makePass({ id: "p2", fundingPeriodId: "fp-2", rewardCostPaise: 2_500, claimedAtIso: "2027-01-31T10:00:00+05:30", returnDate: "2027-02-03", effectiveExpiryAtIso: "2027-02-03T17:00:00+05:30" }),
      ],
      corrections: [],
      fundingPeriods: [
        { id: "fp-1", startDate: "2027-01-01", endDate: "2027-01-30", selectedPackage: "automate", budgetCapPaise: 120_000, staffExpensePaise: 0, extraExpensePaise: 0, contributionPaise: 11_000, unitCostPaise: 2_000 },
        { id: "fp-2", startDate: "2027-01-31", endDate: "2027-03-01", selectedPackage: "automate", budgetCapPaise: 120_000, staffExpensePaise: 0, extraExpensePaise: 0, contributionPaise: 11_000, unitCostPaise: 2_500 },
      ],
      billObservations: [],
    });
    expect(cross.periodSummaries).toHaveLength(2);
    expect(cross.periodSummaries[0]!.spentPaise).toBe(2_000);
    expect(cross.periodSummaries[1]!.reservedPaise).toBe(2_500);
    expect(cross.periodSummaries[0]!.feePaise).toBe(149_900);
    expect(cross.periodSummaries[1]!.feePaise).toBe(149_900);
  });
});
