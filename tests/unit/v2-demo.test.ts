import { describe, expect, it } from "vitest";
import {
  V2_CAP_PAISE,
  V2_LEDGER_BY_STAGE,
  confirmSampleRedemption,
  createInitialV2DemoState,
  expireSamplePass,
  getV2ChartBars,
  saveSamplePass,
  scanSamplePass,
  skipToWednesday,
  startFromMonday,
  switchDemoRole,
  type V2DemoStage,
} from "@/lib/v2-demo";

const EXPECTED_ROWS: Record<
  V2DemoStage,
  { redeemed: number; spent: number; reserved: number; available: number; room: number }
> = {
  mon_before_save: { redeemed: 25, spent: 50_000, reserved: 58_000, available: 12_000, room: 6 },
  mon_after_save: { redeemed: 25, spent: 50_000, reserved: 60_000, available: 10_000, room: 5 },
  wed_open: { redeemed: 40, spent: 80_000, reserved: 30_000, available: 10_000, room: 5 },
  wed_scanned: { redeemed: 40, spent: 80_000, reserved: 30_000, available: 10_000, room: 5 },
  wed_redeemed: { redeemed: 41, spent: 82_000, reserved: 28_000, available: 10_000, room: 5 },
  wed_expired: { redeemed: 40, spent: 80_000, reserved: 28_000, available: 12_000, room: 6 },
};

describe("V2 unified interactive demo", () => {
  it("opens directly on populated Wednesday Owner view (total 40)", () => {
    const state = createInitialV2DemoState();
    expect(state.role).toBe("owner");
    expect(state.stage).toBe("wed_open");
    const bars = getV2ChartBars(state.stage);
    expect(bars.map((b) => [b.label, b.count])).toEqual([
      ["16 Dec", 6],
      ["23 Dec", 10],
      ["30 Dec", 9],
      ["6 Jan", 15],
    ]);
    expect(bars.reduce((sum, b) => sum + b.count, 0)).toBe(40);
  });

  it("matches all 6 exact reconciliation rows and cap invariant", () => {
    for (const [stage, exp] of Object.entries(EXPECTED_ROWS) as [
      V2DemoStage,
      (typeof EXPECTED_ROWS)[V2DemoStage],
    ][]) {
      const row = V2_LEDGER_BY_STAGE[stage];
      expect(row.capPaise).toBe(V2_CAP_PAISE);
      expect(row.redeemed).toBe(exp.redeemed);
      expect(row.spentPaise).toBe(exp.spent);
      expect(row.reservedPaise).toBe(exp.reserved);
      expect(row.availablePaise).toBe(exp.available);
      expect(row.roomForMorePasses).toBe(exp.room);
      expect(row.spentPaise + row.reservedPaise + row.availablePaise).toBe(V2_CAP_PAISE);
    }
  });

  it("switching roles never alters ledger stage or clock", () => {
    let state = startFromMonday(createInitialV2DemoState());
    state = saveSamplePass(state);
    const afterGuest = switchDemoRole(state, "guest");
    const afterStaff = switchDemoRole(afterGuest, "staff");
    const backOwner = switchDemoRole(afterStaff, "owner");

    expect(afterGuest.stage).toBe("mon_after_save");
    expect(afterStaff.stage).toBe("mon_after_save");
    expect(backOwner.stage).toBe("mon_after_save");
  });

  it("duplicate scan and confirm never redeem twice", () => {
    let state = createInitialV2DemoState();
    state = scanSamplePass(state);
    expect(state.stage).toBe("wed_scanned");

    state = confirmSampleRedemption(state);
    expect(state.stage).toBe("wed_redeemed");
    expect(state.duplicateScanAttempted).toBe(false);

    // Scanning again sets rejection flag without altering redeemed count or ledger
    state = scanSamplePass(state);
    expect(state.stage).toBe("wed_redeemed");
    expect(state.duplicateScanAttempted).toBe(true);
    expect(V2_LEDGER_BY_STAGE[state.stage].redeemed).toBe(41);

    // Expiring an already redeemed pass is ignored
    state = expireSamplePass(state);
    expect(state.stage).toBe("wed_redeemed");
  });

  it("expired pass returns ₹20 to available and is never counted as redeemed", () => {
    let state = startFromMonday(createInitialV2DemoState());
    state = saveSamplePass(state);
    state = skipToWednesday(state);
    state = expireSamplePass(state);

    expect(state.stage).toBe("wed_expired");
    expect(V2_LEDGER_BY_STAGE[state.stage].redeemed).toBe(40);
    expect(V2_LEDGER_BY_STAGE[state.stage].spentPaise).toBe(80_000);
    expect(V2_LEDGER_BY_STAGE[state.stage].reservedPaise).toBe(28_000);
    expect(V2_LEDGER_BY_STAGE[state.stage].availablePaise).toBe(12_000);

    // Scanning an expired pass rejects instead of redeeming
    state = scanSamplePass(state);
    expect(state.stage).toBe("wed_expired");
    expect(state.duplicateScanAttempted).toBe(true);
  });
});
