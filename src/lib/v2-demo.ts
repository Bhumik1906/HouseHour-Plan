/**
 * Single V2 unified public demo state machine.
 *
 * Strictly client-side, deterministic, zero database writes, zero camera access,
 * zero real tokens, zero auth carryover.
 *
 * Exact V2 reconciliation (cap = ₹1,200 = 120,000 paise in EVERY row):
 *   1. mon_before_save : Redeemed 25 | Spent ₹500 | Reserved ₹580 | Available ₹120
 *   2. mon_after_save  : Redeemed 25 | Spent ₹500 | Reserved ₹600 | Available ₹100
 *   3. wed_open        : Redeemed 40 | Spent ₹800 | Reserved ₹300 | Available ₹100
 *   4. wed_scanned     : Redeemed 40 | Spent ₹800 | Reserved ₹300 | Available ₹100
 *   5. wed_redeemed    : Redeemed 41 | Spent ₹820 | Reserved ₹280 | Available ₹100
 *   6. wed_expired     : Redeemed 40 | Spent ₹800 | Reserved ₹280 | Available ₹120
 *
 * Invariant: cap === spent + reserved + available on EVERY state.
 */

export type V2DemoRole = "owner" | "guest" | "staff";
export type V2DemoCafeId = "alkapuri_roast" | "racecourse_crumb";
export type V2DemoStage =
  | "mon_before_save"
  | "mon_after_save"
  | "wed_open"
  | "wed_scanned"
  | "wed_redeemed"
  | "wed_expired";

export interface V2DemoLedger {
  capPaise: number;
  unitPaise: number;
  redeemed: number;
  spentPaise: number;
  reservedPaise: number;
  availablePaise: number;
  roomForMorePasses: number;
}

export interface V2DemoCafe {
  id: V2DemoCafeId;
  name: string;
  cityArea: string;
  qualifyingPurchase: string;
  rewardItem: string;
  sampleCode: string;
  wednesdayDate: string;
  wednesdayWindow: string;
  mondayDate: string;
}

export const V2_DEMO_CAFES: readonly V2DemoCafe[] = [
  {
    id: "alkapuri_roast",
    name: "Alkapuri Roast House",
    cityArea: "Alkapuri, Vadodara",
    qualifyingPurchase: "two cold coffees",
    rewardItem: "one mini brownie",
    sampleCode: "SAMPLE-ALKA",
    wednesdayDate: "Wednesday, 6 January 2027",
    wednesdayWindow: "2:00 pm – 5:00 pm IST",
    mondayDate: "Monday, 4 January 2027",
  },
  {
    id: "racecourse_crumb",
    name: "Racecourse Cup & Crumb",
    cityArea: "Racecourse Circle, Vadodara",
    qualifyingPurchase: "two cold coffees",
    rewardItem: "one mini brownie",
    sampleCode: "SAMPLE-RACE",
    wednesdayDate: "Wednesday, 6 January 2027",
    wednesdayWindow: "2:00 pm – 5:00 pm IST",
    mondayDate: "Monday, 4 January 2027",
  },
] as const;

export const V2_CAP_PAISE = 120_000; // ₹1,200
export const V2_UNIT_PAISE = 2_000; // ₹20

export const V2_LEDGER_BY_STAGE: Record<V2DemoStage, V2DemoLedger> = {
  mon_before_save: {
    capPaise: V2_CAP_PAISE,
    unitPaise: V2_UNIT_PAISE,
    redeemed: 25,
    spentPaise: 50_000,
    reservedPaise: 58_000,
    availablePaise: 12_000,
    roomForMorePasses: 6,
  },
  mon_after_save: {
    capPaise: V2_CAP_PAISE,
    unitPaise: V2_UNIT_PAISE,
    redeemed: 25,
    spentPaise: 50_000,
    reservedPaise: 60_000,
    availablePaise: 10_000,
    roomForMorePasses: 5,
  },
  wed_open: {
    capPaise: V2_CAP_PAISE,
    unitPaise: V2_UNIT_PAISE,
    redeemed: 40,
    spentPaise: 80_000,
    reservedPaise: 30_000,
    availablePaise: 10_000,
    roomForMorePasses: 5,
  },
  wed_scanned: {
    capPaise: V2_CAP_PAISE,
    unitPaise: V2_UNIT_PAISE,
    redeemed: 40,
    spentPaise: 80_000,
    reservedPaise: 30_000,
    availablePaise: 10_000,
    roomForMorePasses: 5,
  },
  wed_redeemed: {
    capPaise: V2_CAP_PAISE,
    unitPaise: V2_UNIT_PAISE,
    redeemed: 41,
    spentPaise: 82_000,
    reservedPaise: 28_000,
    availablePaise: 10_000,
    roomForMorePasses: 5,
  },
  wed_expired: {
    capPaise: V2_CAP_PAISE,
    unitPaise: V2_UNIT_PAISE,
    redeemed: 40,
    spentPaise: 80_000,
    reservedPaise: 28_000,
    availablePaise: 12_000,
    roomForMorePasses: 6,
  },
};

export interface V2ChartBar {
  label: string;
  isoDate: string;
  count: number;
}

export function getV2ChartBars(stage: V2DemoStage): V2ChartBar[] {
  const jan6 =
    stage === "mon_before_save" || stage === "mon_after_save"
      ? 0
      : stage === "wed_redeemed"
        ? 16
        : 15;
  return [
    { label: "16 Dec", isoDate: "2026-12-16", count: 6 },
    { label: "23 Dec", isoDate: "2026-12-23", count: 10 },
    { label: "30 Dec", isoDate: "2026-12-30", count: 9 },
    { label: "6 Jan", isoDate: "2027-01-06", count: jan6 },
  ];
}

export const V2_STAGE_LABELS: Record<V2DemoStage, { clock: string; summary: string; passStatus: string }> = {
  mon_before_save: {
    clock: "Monday, 4 Jan 2027 · 4:15 pm IST",
    summary: "Monday before saving — invitation displayed (₹0 reserved yet).",
    passStatus: "Invitation ready",
  },
  mon_after_save: {
    clock: "Monday, 4 Jan 2027 · 4:16 pm IST",
    summary: "Monday immediately after saving — ₹20 moved from available to reserved.",
    passStatus: "Opens Wednesday",
  },
  wed_open: {
    clock: "Wednesday, 6 Jan 2027 · 2:40 pm IST",
    summary: "Wednesday window open — 15 other existing passes were redeemed between Monday and Wednesday.",
    passStatus: "Valid now",
  },
  wed_scanned: {
    clock: "Wednesday, 6 Jan 2027 · 2:41 pm IST",
    summary: "Scan checked (read-only) — awaiting staff confirmation of paid order.",
    passStatus: "Valid now · reviewing",
  },
  wed_redeemed: {
    clock: "Wednesday, 6 Jan 2027 · 2:41 pm IST",
    summary: "Confirmed sample redemption — ₹20 moved from reserved to spent once.",
    passStatus: "Used",
  },
  wed_expired: {
    clock: "Wednesday, 6 Jan 2027 · 5:01 pm IST",
    summary: "Sample pass expired unused — ₹20 returned to available. Other 14 reservations remain in later windows.",
    passStatus: "Expired",
  },
};

export interface V2DemoState {
  cafeId: V2DemoCafeId;
  role: V2DemoRole;
  stage: V2DemoStage;
  duplicateScanAttempted: boolean;
}

/**
 * Opens directly on the populated Owner example (Wednesday 6 Jan 2027, 2:40 pm IST)
 * showing 6, 10, 9, and 15 redemptions (total 40), ₹800 spent, ₹300 reserved, ₹100 available.
 */
export function createInitialV2DemoState(cafeId: V2DemoCafeId = "alkapuri_roast"): V2DemoState {
  return {
    cafeId,
    role: "owner",
    stage: "wed_open",
    duplicateScanAttempted: false,
  };
}

export function getV2Cafe(cafeId: V2DemoCafeId): V2DemoCafe {
  return V2_DEMO_CAFES.find((c) => c.id === cafeId) ?? V2_DEMO_CAFES[0]!;
}

export function switchDemoRole(state: V2DemoState, role: V2DemoRole): V2DemoState {
  // Switching roles changes the visible task ONLY — never alters ledger or clock!
  return { ...state, role };
}

export function saveSamplePass(state: V2DemoState): V2DemoState {
  if (state.stage !== "mon_before_save") return state;
  return { ...state, stage: "mon_after_save", duplicateScanAttempted: false };
}

export function skipToWednesday(state: V2DemoState): V2DemoState {
  if (state.stage === "mon_before_save" || state.stage === "mon_after_save") {
    return { ...state, stage: "wed_open", duplicateScanAttempted: false };
  }
  return state;
}

export function scanSamplePass(state: V2DemoState): V2DemoState {
  if (state.stage === "wed_redeemed" || state.stage === "wed_expired") {
    return { ...state, duplicateScanAttempted: true };
  }
  if (state.stage === "wed_open") {
    return { ...state, stage: "wed_scanned", duplicateScanAttempted: false };
  }
  return state;
}

export function confirmSampleRedemption(state: V2DemoState): V2DemoState {
  if (state.stage === "wed_scanned" || state.stage === "wed_open") {
    return { ...state, stage: "wed_redeemed", duplicateScanAttempted: false };
  }
  return { ...state, duplicateScanAttempted: true };
}

export function expireSamplePass(state: V2DemoState): V2DemoState {
  if (state.stage === "wed_redeemed") return state; // cannot expire an already redeemed pass
  return { ...state, stage: "wed_expired", duplicateScanAttempted: false };
}

export function startFromMonday(state: V2DemoState): V2DemoState {
  return { ...state, stage: "mon_before_save", duplicateScanAttempted: false };
}
