/**
 * Isolated client-side Wednesday Demo fixture & state machine.
 *
 * Strictly zero live mutations, zero auth carryover, zero production tokens,
 * zero redeemable QR codes, zero live redemption endpoints.
 * All dates and values are fixed fictional fixtures.
 */

export type DemoCafeId = "alkapuri_roast" | "racecourse_crumb";
export type DemoPerspective = "owner" | "guest" | "staff";
export type DemoStep = 1 | 2 | 3 | 4 | 5;
export type DemoSimulatedTime =
  | "mon_post_purchase"
  | "wed_window_open"
  | "wed_window_expired";
export type DemoReturnOutcome = "redeemed" | "already_used" | "expired";

export interface DemoStoryboardFrame {
  number: number;
  label: string;
  visual: string;
  caption: string;
}

export interface DemoCafeFixture {
  id: DemoCafeId;
  name: string;
  neighbourhood: string;
  initialDrink: string;
  qualifyingPurchase: string;
  rewardItem: string;
  rewardUnitPaise: number; // ₹20 -> 2000
  capPaise: number; // ₹1,200 -> 120000
  maxRewards: number; // 60
  breakEvenExampleOrders: number;
  avgOrderContributionPaise: number;
  demoCode: string;
  issueDateLabel: string;
  returnWindowLabel: string;
  returnShortDate: string;
  expiryLabel: string;
  storyboard: readonly DemoStoryboardFrame[];
}

export const DEMO_TIME_LABELS: Record<DemoSimulatedTime, string> = {
  mon_post_purchase: "Mon 4 Jan 2027, 4:15 pm IST (simulated)",
  wed_window_open: "Wed 6 Jan 2027, 2:40 pm IST (simulated)",
  wed_window_expired: "Wed 6 Jan 2027, 5:10 pm IST (simulated)",
};

export const DEMO_CAFES: readonly DemoCafeFixture[] = [
  {
    id: "alkapuri_roast",
    name: "Alkapuri Roast House",
    neighbourhood: "Alkapuri, Vadodara (fictional)",
    initialDrink: "1 Iced Filter Coffee (paid)",
    qualifyingPurchase: "Buy 2 cold coffees",
    rewardItem: "1 mini brownie",
    rewardUnitPaise: 2_000, // ₹20
    capPaise: 120_000, // ₹1,200
    maxRewards: 60,
    breakEvenExampleOrders: 15,
    avgOrderContributionPaise: 8_000, // ₹80 illustrative margin per extra order
    demoCode: "DEMO-ALKA-WED",
    issueDateLabel: "Monday 4 January 2027",
    returnWindowLabel: "Wednesday 6 January 2027, 2:00 pm inclusive to 5:00 pm exclusive IST",
    returnShortDate: "Wed 6 Jan 2027 · 2–5 pm IST",
    expiryLabel: "Expires Wed 6 Jan 2027 at 5:00 pm IST",
    storyboard: [
      {
        number: 1,
        label: "0–3s · Hook",
        visual: "Cold coffee poured over ice at a quiet afternoon table.",
        caption: "“Quiet Wednesday? Turn Monday’s coffee into a mid-week plan.”",
      },
      {
        number: 2,
        label: "3–7s · First visit",
        visual: "Guest pays at counter; staff hold up a sample pass card.",
        caption: "“Buy any coffee Mon–Tue to save a return pass — no app needed.”",
      },
      {
        number: 3,
        label: "7–11s · Clear terms",
        visual: "Close-up of mini brownie next to two cold coffees.",
        caption: "“Return Wed 6 Jan 2027, 2–5 pm IST. Buy 2 cold coffees, add 1 mini brownie.”",
      },
      {
        number: 4,
        label: "11–15s · Window reminder",
        visual: "Clock cue + warm counter shot.",
        caption: "“Save after paying. Watching this Reel does not unlock a free item.”",
      },
    ],
  },
  {
    id: "racecourse_crumb",
    name: "Racecourse Cup & Crumb",
    neighbourhood: "Racecourse Circle, Vadodara (fictional)",
    initialDrink: "1 Classic Cold Brew (paid)",
    qualifyingPurchase: "Buy 2 cold coffees",
    rewardItem: "1 mini brownie",
    rewardUnitPaise: 2_000, // ₹20
    capPaise: 120_000, // ₹1,200
    maxRewards: 60,
    breakEvenExampleOrders: 15,
    avgOrderContributionPaise: 8_000,
    demoCode: "DEMO-RACE-WED",
    issueDateLabel: "Monday 4 January 2027",
    returnWindowLabel: "Wednesday 6 January 2027, 2:00 pm inclusive to 5:00 pm exclusive IST",
    returnShortDate: "Wed 6 Jan 2027 · 2–5 pm IST",
    expiryLabel: "Expires Wed 6 Jan 2027 at 5:00 pm IST",
    storyboard: [
      {
        number: 1,
        label: "0–3s · Hook",
        visual: "Two cold coffees landing on a sunlit wooden counter.",
        caption: "“Bring a friend back this Wednesday afternoon.”",
      },
      {
        number: 2,
        label: "3–7s · Counter code",
        visual: "Barista finishes billing and points to a paper cue card.",
        caption: "“Paid guests get a sample Wednesday pass right at the counter.”",
      },
      {
        number: 3,
        label: "7–11s · Return offer",
        visual: "Mini brownie plated beside two iced coffees.",
        caption: "“Wed 6 Jan 2027, 2–5 pm IST · Buy 2 cold coffees for 1 mini brownie.”",
      },
      {
        number: 4,
        label: "11–15s · Honest CTA",
        visual: "Clean static end-card with café timing and expiry.",
        caption: "“No phone number needed. Strictly while the 2–5 pm window is open.”",
      },
    ],
  },
] as const;

export interface DemoState {
  cafeId: DemoCafeId;
  step: DemoStep;
  perspective: DemoPerspective;
  simulatedTime: DemoSimulatedTime;
  passSaved: boolean;
  returnOutcome: DemoReturnOutcome;
  summaryStage: "claimed" | "redeemed";
}

export interface DemoBudgetSnapshot {
  capPaise: number;
  reservedPaise: number;
  spentPaise: number;
  availablePaise: number;
}

export function createInitialDemoState(cafeId: DemoCafeId = "alkapuri_roast"): DemoState {
  return {
    cafeId,
    step: 1,
    perspective: "owner",
    simulatedTime: "mon_post_purchase",
    passSaved: false,
    returnOutcome: "redeemed",
    summaryStage: "redeemed",
  };
}

export function getDemoCafe(cafeId: DemoCafeId): DemoCafeFixture {
  return DEMO_CAFES.find((c) => c.id === cafeId) ?? DEMO_CAFES[0]!;
}

/**
 * Pure fixture ledger preview showing why a single reward is never deducted twice.
 * Cap: ₹1,200 (120,000 paise), Reward unit cost: ₹20 (2,000 paise).
 * - On claim (reserved): reserved = ₹20, spent = ₹0, available = ₹1,180.
 * - On redemption (settled): reserved = ₹0, spent = ₹20, available = ₹1,180.
 */
export function computeDemoBudget(
  cafe: DemoCafeFixture,
  stage: "claimed" | "redeemed"
): DemoBudgetSnapshot {
  const capPaise = cafe.capPaise;
  const rewardPaise = cafe.rewardUnitPaise;
  if (stage === "claimed") {
    return {
      capPaise,
      reservedPaise: rewardPaise,
      spentPaise: 0,
      availablePaise: capPaise - rewardPaise,
    };
  }
  return {
    capPaise,
    reservedPaise: 0,
    spentPaise: rewardPaise,
    availablePaise: capPaise - rewardPaise,
  };
}

export function defaultPerspectiveForStep(step: DemoStep): DemoPerspective {
  switch (step) {
    case 1:
      return "owner";
    case 2:
      return "staff";
    case 3:
      return "guest";
    case 4:
      return "staff";
    case 5:
      return "owner";
  }
}

export function defaultTimeForStep(step: DemoStep): DemoSimulatedTime {
  if (step >= 4) return "wed_window_open";
  return "mon_post_purchase";
}

export const DEMO_STEP_TITLES: Record<DemoStep, string> = {
  1: "Campaign & storyboard",
  2: "Initial paid visit",
  3: "Saved return pass",
  4: "Return window check",
  5: "Owner summary",
};
