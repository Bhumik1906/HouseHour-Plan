import { describe, expect, it } from "vitest";
import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  PLANS,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
  getPlanBySlug,
  parsePilotPlan,
} from "@/lib/pricing";
import { brandConfig } from "@/lib/brand";
import {
  DEMO_CAFES,
  computeDemoBudget,
  createInitialDemoState,
  defaultPerspectiveForStep,
  defaultTimeForStep,
  getDemoCafe,
} from "@/lib/demo-fixture";

describe("Brand & pricing single source of truth", () => {
  it("uses HouseHour with both Hs capitalised by default", () => {
    expect(brandConfig.name).toBe("HouseHour");
  });

  it("stores proposed prices as integer paise summing accurately", () => {
    expect(Number.isInteger(AUTOMATE_PRICE_PAISE)).toBe(true);
    expect(Number.isInteger(STUDIO_PRICE_PAISE)).toBe(true);
    expect(Number.isInteger(CAMPAIGN_PARTNER_PRICE_PAISE)).toBe(true);
    expect(AUTOMATE_PRICE_PAISE).toBe(149_900);
    expect(STUDIO_PRICE_PAISE).toBe(250_000);
    expect(CAMPAIGN_PARTNER_PRICE_PAISE).toBe(AUTOMATE_PRICE_PAISE + STUDIO_PRICE_PAISE);
    expect(CAMPAIGN_PARTNER_PRICE_PAISE).toBe(399_900);
  });

  it("formats Indian rupees with en-IN separators", () => {
    expect(formatPaiseToINR(149_900)).toBe("₹1,499");
    expect(formatPaiseToINR(250_000)).toBe("₹2,500");
    expect(formatPaiseToINR(399_900)).toBe("₹3,999");
    expect(formatPaiseToINR(120_000)).toBe("₹1,200");
    expect(formatPaiseToINR(2_000)).toBe("₹20");
    expect(formatPaiseToINR(118_000)).toBe("₹1,180");
    expect(() => formatPaiseToINR(1499.5)).toThrow();
  });

  it("exposes Campaign Partner with separate Automate and Studio breakdown", () => {
    const flagship = getPlanBySlug("campaign_partner");
    expect(flagship).toBeDefined();
    expect(flagship?.breakdown?.map((b) => b.pricePaise)).toEqual([149_900, 250_000]);
    expect(PLANS).toHaveLength(3);
  });

  it("parses valid plan query params and falls back to help_me_choose", () => {
    expect(parsePilotPlan("automate")).toBe("automate");
    expect(parsePilotPlan("studio")).toBe("studio");
    expect(parsePilotPlan("campaign_partner")).toBe("campaign_partner");
    expect(parsePilotPlan("unknown_value")).toBe("help_me_choose");
    expect(parsePilotPlan(undefined)).toBe("help_me_choose");
  });
});

describe("Wednesday demo fixture", () => {
  it("provides two distinct fictional cafés with isolated initial state", () => {
    expect(DEMO_CAFES).toHaveLength(2);
    expect(DEMO_CAFES[0]?.name).not.toBe(DEMO_CAFES[1]?.name);
    expect(DEMO_CAFES[0]?.demoCode).not.toBe(DEMO_CAFES[1]?.demoCode);
    const a = createInitialDemoState("alkapuri_roast");
    const b = createInitialDemoState("racecourse_crumb");
    expect(a.cafeId).not.toBe(b.cafeId);
    expect(a.step).toBe(1);
    expect(b.step).toBe(1);
    expect(a.simulatedTime).toBe("mon_post_purchase");
  });

  it("transitions ₹1,200 / ₹20 budget cleanly without double deduction", () => {
    const cafe = getDemoCafe("alkapuri_roast");
    const claimed = computeDemoBudget(cafe, "claimed");
    expect(claimed).toEqual({
      capPaise: 120_000,
      reservedPaise: 2_000,
      spentPaise: 0,
      availablePaise: 118_000,
    });

    const redeemed = computeDemoBudget(cafe, "redeemed");
    expect(redeemed).toEqual({
      capPaise: 120_000,
      reservedPaise: 0,
      spentPaise: 2_000,
      availablePaise: 118_000,
    });
  });

  it("maps default perspective and simulated time per step", () => {
    expect(defaultPerspectiveForStep(1)).toBe("owner");
    expect(defaultPerspectiveForStep(2)).toBe("staff");
    expect(defaultPerspectiveForStep(3)).toBe("guest");
    expect(defaultTimeForStep(3)).toBe("mon_post_purchase");
    expect(defaultTimeForStep(4)).toBe("wed_window_open");
    expect(defaultTimeForStep(5)).toBe("wed_window_open");
  });
});
