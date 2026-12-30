import { describe, expect, it } from "vitest";
import {
  compute30DayEndDate,
  getIstParts,
  getNextEligibleReturnDate,
  isExistingWindowOpenNow,
  periodEndExclusiveIso,
  validateOfferSchedule,
} from "@/lib/schedule";

describe("Asia/Kolkata schedule & window rules", () => {
  const monJan4Ist = new Date("2027-01-04T06:00:00Z"); // Mon 4 Jan 2027, 11:30 am IST

  it("computes exact 30-day inclusive period and day-31 exclusive end", () => {
    expect(compute30DayEndDate("2027-01-04")).toBe("2027-02-02");
    expect(periodEndExclusiveIso("2027-01-04")).toBe("2027-02-03T00:00:00+05:30");
  });

  it("returns Wed 6 Jan when earned on Mon 4 Jan 2027", () => {
    const next = getNextEligibleReturnDate(
      ["2027-01-06", "2027-01-13", "2027-01-20", "2027-01-27"],
      monJan4Ist,
      "2027-01-04",
      "2027-02-02"
    );
    expect(next).toBe("2027-01-06");
  });

  it("skips Wed 6 Jan comparison day and picks Wed 13 Jan", () => {
    const res = validateOfferSchedule(
      {
        periodStartDate: "2027-01-04",
        periodEndDate: "2027-02-02",
        weekday: 3,
        startTimeLocal: "14:00",
        endTimeLocal: "17:00",
        activeDates: ["2027-01-13", "2027-01-20", "2027-01-27"],
        comparisonDates: ["2027-01-06"],
      },
      monJan4Ist
    );
    expect(res.ok).toBe(true);
    expect(res.nextEligibleDate).toBe("2027-01-13");
  });

  it("never picks same-day Wednesday even at 09:00 IST morning", () => {
    const wedMorning = new Date("2027-01-06T03:30:00Z"); // 09:00 IST
    expect(getIstParts(wedMorning).isoDate).toBe("2027-01-06");
    const next = getNextEligibleReturnDate(
      ["2027-01-06", "2027-01-13"],
      wedMorning,
      "2027-01-04",
      "2027-02-02"
    );
    expect(next).toBe("2027-01-13");
  });

  it("enforces exact 13:59:59 / 14:00:00 / 16:59:59 / 17:00:00 IST window boundaries", () => {
    const schedule = {
      activeDates: ["2027-01-06"],
      comparisonDates: [],
      startTimeLocal: "14:00",
      endTimeLocal: "17:00",
    };

    expect(isExistingWindowOpenNow(schedule, new Date("2027-01-06T08:29:59Z")).open).toBe(false); // 13:59:59 IST
    expect(isExistingWindowOpenNow(schedule, new Date("2027-01-06T08:30:00Z")).open).toBe(true);  // 14:00:00 IST
    expect(isExistingWindowOpenNow(schedule, new Date("2027-01-06T11:29:59Z")).open).toBe(true);  // 16:59:59 IST
    expect(isExistingWindowOpenNow(schedule, new Date("2027-01-06T11:30:00Z")).open).toBe(false); // 17:00:00 IST
  });

  it("derives IST calendar date regardless of UTC/other timezone midnight rollover", () => {
    // 2027-01-05 20:00:00 UTC is already 2027-01-06 01:30:00 IST!
    const utcLateNight = new Date("2027-01-05T20:00:00Z");
    expect(getIstParts(utcLateNight).isoDate).toBe("2027-01-06");
    const next = getNextEligibleReturnDate(
      ["2027-01-06", "2027-01-13"],
      utcLateNight,
      "2027-01-04",
      "2027-02-02"
    );
    expect(next).toBe("2027-01-13");
  });

  it("rejects conflicting, duplicate, reversed, zero-length, overnight, past and out-of-period dates", () => {
    const res = validateOfferSchedule(
      {
        periodStartDate: "2027-01-04",
        periodEndDate: "2027-02-02",
        weekday: 3,
        startTimeLocal: "17:00",
        endTimeLocal: "14:00",
        activeDates: ["2026-12-30", "2027-01-06", "2027-01-06", "2027-02-10"],
        comparisonDates: ["2027-01-06"],
      },
      monJan4Ist
    );
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => /Overnight or reversed/.test(e))).toBe(true);
    expect(res.errors.some((e) => /Duplicate active/.test(e))).toBe(true);
    expect(res.errors.some((e) => /both an active/.test(e))).toBe(true);
    expect(res.errors.some((e) => /outside the funded period/.test(e))).toBe(true);
    expect(res.errors.some((e) => /Past date/.test(e))).toBe(true);

    const zeroLen = validateOfferSchedule(
      {
        periodStartDate: "2027-01-04",
        periodEndDate: "2027-02-02",
        weekday: 3,
        startTimeLocal: "14:00",
        endTimeLocal: "14:00",
        activeDates: ["2027-01-06"],
        comparisonDates: [],
      },
      monJan4Ist
    );
    expect(zeroLen.errors.some((e) => /zero-length/.test(e))).toBe(true);
  });

  it("reports no future return date cleanly when period is exhausted", () => {
    const endOfPeriod = new Date("2027-02-01T10:00:00Z");
    const res = validateOfferSchedule(
      {
        periodStartDate: "2027-01-04",
        periodEndDate: "2027-02-02",
        weekday: 3,
        startTimeLocal: "14:00",
        endTimeLocal: "17:00",
        activeDates: ["2027-01-06", "2027-01-13"],
        comparisonDates: [],
      },
      endOfPeriod,
      { existingActiveDates: ["2027-01-06", "2027-01-13"], requireFutureDate: true }
    );
    expect(res.ok).toBe(false);
    expect(res.hasFutureActiveDate).toBe(false);
    expect(res.errors.some((e) => /No future return date/.test(e))).toBe(true);
  });
});
